/**
 * Articulated 3D Ragdoll Physics Controller
 * Manages Cannon-es rigid bodies, joints (ConeTwist / Hinge / PointToPoint),
 * Three.js meshes, injury calculation per body part, and stunt detection.
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { BodyPartId, BodyPartStatus, CharacterConfig, PartHealthStatus, StuntType } from '../types/game';
import { sounds } from '../audio/soundEffects';

export interface RagdollPart {
  id: BodyPartId;
  body: CANNON.Body;
  mesh: THREE.Mesh | THREE.Group;
  initialOffset: CANNON.Vec3;
}

export class ArticulatedRagdoll {
  public parts: Map<BodyPartId, RagdollPart> = new Map();
  public constraints: CANNON.Constraint[] = [];
  public group: THREE.Group = new THREE.Group();
  public isRagdoll: boolean = false;
  public isDead: boolean = false;

  // Trackers for stunts & physics
  public previousHeadRotation: THREE.Euler = new THREE.Euler();
  public accumulatedFlipAngleX: number = 0;
  public accumulatedFlipAngleZ: number = 0;
  public lastImpactTime: number = 0;
  public consecutiveFlips: number = 0;

  // Character config
  private config: CharacterConfig;
  private world: CANNON.World;
  private scene: THREE.Scene;

  // Body part damage tracker
  public bodyPartsStatus: Record<BodyPartId, BodyPartStatus>;

  constructor(world: CANNON.World, scene: THREE.Scene, config: CharacterConfig) {
    this.world = world;
    this.scene = scene;
    this.config = config;

    this.bodyPartsStatus = {
      head: { id: 'head', name: 'Head', nameJa: '頭部', status: 'normal', damage: 0, impactVelocity: 0 },
      neck: { id: 'neck', name: 'Neck', nameJa: '首', status: 'normal', damage: 0, impactVelocity: 0 },
      torso: { id: 'torso', name: 'Torso', nameJa: '胴体', status: 'normal', damage: 0, impactVelocity: 0 },
      pelvis: { id: 'pelvis', name: 'Pelvis', nameJa: '腰部', status: 'normal', damage: 0, impactVelocity: 0 },
      leftUpperArm: { id: 'leftUpperArm', name: 'Left Upper Arm', nameJa: '左上腕', status: 'normal', damage: 0, impactVelocity: 0 },
      leftForearm: { id: 'leftForearm', name: 'Left Forearm', nameJa: '左前腕', status: 'normal', damage: 0, impactVelocity: 0 },
      leftHand: { id: 'leftHand', name: 'Left Hand', nameJa: '左手', status: 'normal', damage: 0, impactVelocity: 0 },
      rightUpperArm: { id: 'rightUpperArm', name: 'Right Upper Arm', nameJa: '右上腕', status: 'normal', damage: 0, impactVelocity: 0 },
      rightForearm: { id: 'rightForearm', name: 'Right Forearm', nameJa: '右前腕', status: 'normal', damage: 0, impactVelocity: 0 },
      rightHand: { id: 'rightHand', name: 'Right Hand', nameJa: '右手', status: 'normal', damage: 0, impactVelocity: 0 },
      leftThigh: { id: 'leftThigh', name: 'Left Thigh', nameJa: '左太腿', status: 'normal', damage: 0, impactVelocity: 0 },
      leftShin: { id: 'leftShin', name: 'Left Shin', nameJa: '左脛', status: 'normal', damage: 0, impactVelocity: 0 },
      leftFoot: { id: 'leftFoot', name: 'Left Foot', nameJa: '左足', status: 'normal', damage: 0, impactVelocity: 0 },
      rightThigh: { id: 'rightThigh', name: 'Right Thigh', nameJa: '右太腿', status: 'normal', damage: 0, impactVelocity: 0 },
      rightShin: { id: 'rightShin', name: 'Right Shin', nameJa: '右脛', status: 'normal', damage: 0, impactVelocity: 0 },
      rightFoot: { id: 'rightFoot', name: 'Right Foot', nameJa: '右足', status: 'normal', damage: 0, impactVelocity: 0 },
    };

    this.buildRagdoll();
    this.scene.add(this.group);
  }

  private getPhysiqueScale(): { sx: number; sy: number; sz: number; massScale: number } {
    switch (this.config.bodyPhysique) {
      case 'LIGHT':
        return { sx: 0.8, sy: 0.9, sz: 0.8, massScale: 0.55 * this.config.massMultiplier };
      case 'HEAVY':
        return { sx: 1.25, sy: 1.05, sz: 1.25, massScale: 1.6 * this.config.massMultiplier };
      case 'SUMO':
        return { sx: 1.6, sy: 1.1, sz: 1.6, massScale: 2.5 * this.config.massMultiplier };
      case 'NORMAL':
      default:
        return { sx: 1.0, sy: 1.0, sz: 1.0, massScale: 1.0 * this.config.massMultiplier };
    }
  }

  private createMaterial(colorHex: string, roughness: number = 0.5, metalness: number = 0.1): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      roughness,
      metalness,
      shadowSide: THREE.DoubleSide,
    });
  }

  private buildRagdoll() {
    const scale = this.getPhysiqueScale();
    const skinMat = this.createMaterial(this.config.colorSkin);
    const shirtMat = this.createMaterial(this.config.colorShirt);
    const pantsMat = this.createMaterial(this.config.colorPants);
    const shoeMat = this.createMaterial('#1e293b', 0.8, 0.2);

    // Collision filter groups
    const GROUP_PLAYER = 1;
    const GROUP_ENVIRONMENT = 2;

    // Helper to create body part
    const createPart = (
      id: BodyPartId,
      shape: CANNON.Shape,
      meshGeom: THREE.BufferGeometry,
      material: THREE.Material,
      mass: number,
      pos: CANNON.Vec3
    ): RagdollPart => {
      const body = new CANNON.Body({
        mass: mass * scale.massScale,
        position: pos,
        linearDamping: 0.05,
        angularDamping: 0.08,
        collisionFilterGroup: GROUP_PLAYER,
        collisionFilterMask: GROUP_ENVIRONMENT | GROUP_PLAYER,
      });
      body.addShape(shape);
      (body as any).userData = { partId: id, isRagdollPart: true, ragdollRef: this };

      const mesh = new THREE.Mesh(meshGeom, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);

      // Listen to collisions on individual body parts
      body.addEventListener('collide', (e: any) => {
        const contact = e.contact;
        const impactSpeed = contact.getImpactVelocityAlongNormal();
        this.handlePartCollision(id, impactSpeed, e.body);
      });

      const part: RagdollPart = { id, body, mesh, initialOffset: pos.clone() };
      this.parts.set(id, part);
      this.world.addBody(body);
      return part;
    };

    // 1. Torso (Chest)
    const torsoShape = new CANNON.Box(new CANNON.Vec3(0.24 * scale.sx, 0.22 * scale.sy, 0.15 * scale.sz));
    const torsoGeom = new THREE.BoxGeometry(0.48 * scale.sx, 0.44 * scale.sy, 0.3 * scale.sz);
    const torso = createPart('torso', torsoShape, torsoGeom, shirtMat, 18, new CANNON.Vec3(0, 1.45, 0));

    // 2. Pelvis (Hips)
    const pelvisShape = new CANNON.Box(new CANNON.Vec3(0.22 * scale.sx, 0.14 * scale.sy, 0.14 * scale.sz));
    const pelvisGeom = new THREE.BoxGeometry(0.44 * scale.sx, 0.28 * scale.sy, 0.28 * scale.sz);
    const pelvis = createPart('pelvis', pelvisShape, pelvisGeom, pantsMat, 15, new CANNON.Vec3(0, 1.1, 0));

    // 3. Head
    const headRadius = 0.22 * scale.sx;
    const headShape = new CANNON.Sphere(headRadius);
    const headGeom = new THREE.SphereGeometry(headRadius, 16, 16);
    const head = createPart('head', headShape, headGeom, skinMat, 4.5, new CANNON.Vec3(0, 1.95, 0));

    // Add face eyes/accessories to head mesh
    this.decorateHead(head.mesh as THREE.Mesh, headRadius);

    // 4. Upper & Fore Arms (Left & Right)
    const armRadius = 0.08 * scale.sx;
    const upperArmLength = 0.26 * scale.sy;
    const forearmLength = 0.24 * scale.sy;

    // Left Arm
    const leftUpperArm = createPart(
      'leftUpperArm',
      new CANNON.Cylinder(armRadius, armRadius, upperArmLength, 8),
      new THREE.CylinderGeometry(armRadius, armRadius, upperArmLength, 12),
      shirtMat,
      3.0,
      new CANNON.Vec3(-(0.35 * scale.sx), 1.48, 0)
    );
    const leftForearm = createPart(
      'leftForearm',
      new CANNON.Cylinder(armRadius * 0.9, armRadius * 0.9, forearmLength, 8),
      new THREE.CylinderGeometry(armRadius * 0.9, armRadius * 0.9, forearmLength, 12),
      skinMat,
      2.0,
      new CANNON.Vec3(-(0.35 * scale.sx), 1.2, 0)
    );

    // Right Arm
    const rightUpperArm = createPart(
      'rightUpperArm',
      new CANNON.Cylinder(armRadius, armRadius, upperArmLength, 8),
      new THREE.CylinderGeometry(armRadius, armRadius, upperArmLength, 12),
      shirtMat,
      3.0,
      new CANNON.Vec3(0.35 * scale.sx, 1.48, 0)
    );
    const rightForearm = createPart(
      'rightForearm',
      new CANNON.Cylinder(armRadius * 0.9, armRadius * 0.9, forearmLength, 8),
      new THREE.CylinderGeometry(armRadius * 0.9, armRadius * 0.9, forearmLength, 12),
      skinMat,
      2.0,
      new CANNON.Vec3(0.35 * scale.sx, 1.2, 0)
    );

    // 5. Thighs & Shins (Left & Right)
    const legRadius = 0.11 * scale.sx;
    const thighLength = 0.36 * scale.sy;
    const shinLength = 0.36 * scale.sy;

    // Left Leg
    const leftThigh = createPart(
      'leftThigh',
      new CANNON.Cylinder(legRadius, legRadius, thighLength, 8),
      new THREE.CylinderGeometry(legRadius, legRadius, thighLength, 12),
      pantsMat,
      7.0,
      new CANNON.Vec3(-(0.14 * scale.sx), 0.78, 0)
    );
    const leftShin = createPart(
      'leftShin',
      new CANNON.Cylinder(legRadius * 0.85, legRadius * 0.85, shinLength, 8),
      new THREE.CylinderGeometry(legRadius * 0.85, legRadius * 0.85, shinLength, 12),
      shoeMat,
      5.0,
      new CANNON.Vec3(-(0.14 * scale.sx), 0.38, 0)
    );

    // Right Leg
    const rightThigh = createPart(
      'rightThigh',
      new CANNON.Cylinder(legRadius, legRadius, thighLength, 8),
      new THREE.CylinderGeometry(legRadius, legRadius, thighLength, 12),
      pantsMat,
      7.0,
      new CANNON.Vec3(0.14 * scale.sx, 0.78, 0)
    );
    const rightShin = createPart(
      'rightShin',
      new CANNON.Cylinder(legRadius * 0.85, legRadius * 0.85, shinLength, 8),
      new THREE.CylinderGeometry(legRadius * 0.85, legRadius * 0.85, shinLength, 12),
      shoeMat,
      5.0,
      new CANNON.Vec3(0.14 * scale.sx, 0.38, 0)
    );

    // Add Joints / Constraints
    // Spine Joint: Torso -> Pelvis (ConeTwist for organic bending)
    const spineJoint = new CANNON.ConeTwistConstraint(torso.body, pelvis.body, {
      pivotA: new CANNON.Vec3(0, -(0.22 * scale.sy), 0),
      pivotB: new CANNON.Vec3(0, 0.14 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, 1, 0),
      angle: Math.PI / 4,
      twistAngle: Math.PI / 6,
    });
    this.constraints.push(spineJoint);
    this.world.addConstraint(spineJoint);

    // Neck Joint: Head -> Torso
    const neckJoint = new CANNON.ConeTwistConstraint(head.body, torso.body, {
      pivotA: new CANNON.Vec3(0, -headRadius, 0),
      pivotB: new CANNON.Vec3(0, 0.22 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, 1, 0),
      angle: Math.PI / 3,
      twistAngle: Math.PI / 4,
    });
    this.constraints.push(neckJoint);
    this.world.addConstraint(neckJoint);

    // Shoulders
    const leftShoulder = new CANNON.ConeTwistConstraint(leftUpperArm.body, torso.body, {
      pivotA: new CANNON.Vec3(0, upperArmLength * 0.5, 0),
      pivotB: new CANNON.Vec3(-(0.28 * scale.sx), 0.18 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(-1, 0, 0),
      angle: Math.PI / 2,
      twistAngle: Math.PI / 3,
    });
    this.constraints.push(leftShoulder);
    this.world.addConstraint(leftShoulder);

    const rightShoulder = new CANNON.ConeTwistConstraint(rightUpperArm.body, torso.body, {
      pivotA: new CANNON.Vec3(0, upperArmLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0.28 * scale.sx, 0.18 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(1, 0, 0),
      angle: Math.PI / 2,
      twistAngle: Math.PI / 3,
    });
    this.constraints.push(rightShoulder);
    this.world.addConstraint(rightShoulder);

    // Elbows
    const leftElbow = new CANNON.HingeConstraint(leftUpperArm.body, leftForearm.body, {
      pivotA: new CANNON.Vec3(0, -upperArmLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0, forearmLength * 0.5, 0),
      axisA: new CANNON.Vec3(1, 0, 0),
      axisB: new CANNON.Vec3(1, 0, 0),
    });
    this.constraints.push(leftElbow);
    this.world.addConstraint(leftElbow);

    const rightElbow = new CANNON.HingeConstraint(rightUpperArm.body, rightForearm.body, {
      pivotA: new CANNON.Vec3(0, -upperArmLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0, forearmLength * 0.5, 0),
      axisA: new CANNON.Vec3(1, 0, 0),
      axisB: new CANNON.Vec3(1, 0, 0),
    });
    this.constraints.push(rightElbow);
    this.world.addConstraint(rightElbow);

    // Hips
    const leftHip = new CANNON.ConeTwistConstraint(leftThigh.body, pelvis.body, {
      pivotA: new CANNON.Vec3(0, thighLength * 0.5, 0),
      pivotB: new CANNON.Vec3(-(0.14 * scale.sx), -0.14 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, -1, 0),
      angle: Math.PI / 2.5,
      twistAngle: Math.PI / 4,
    });
    this.constraints.push(leftHip);
    this.world.addConstraint(leftHip);

    const rightHip = new CANNON.ConeTwistConstraint(rightThigh.body, pelvis.body, {
      pivotA: new CANNON.Vec3(0, thighLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0.14 * scale.sx, -0.14 * scale.sy, 0),
      axisA: new CANNON.Vec3(0, 1, 0),
      axisB: new CANNON.Vec3(0, -1, 0),
      angle: Math.PI / 2.5,
      twistAngle: Math.PI / 4,
    });
    this.constraints.push(rightHip);
    this.world.addConstraint(rightHip);

    // Knees
    const leftKnee = new CANNON.HingeConstraint(leftThigh.body, leftShin.body, {
      pivotA: new CANNON.Vec3(0, -thighLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0, shinLength * 0.5, 0),
      axisA: new CANNON.Vec3(1, 0, 0),
      axisB: new CANNON.Vec3(1, 0, 0),
    });
    this.constraints.push(leftKnee);
    this.world.addConstraint(leftKnee);

    const rightKnee = new CANNON.HingeConstraint(rightThigh.body, rightShin.body, {
      pivotA: new CANNON.Vec3(0, -thighLength * 0.5, 0),
      pivotB: new CANNON.Vec3(0, shinLength * 0.5, 0),
      axisA: new CANNON.Vec3(1, 0, 0),
      axisB: new CANNON.Vec3(1, 0, 0),
    });
    this.constraints.push(rightKnee);
    this.world.addConstraint(rightKnee);

    // Start in Kinematic (Animated / Controlled) mode by default
    this.setRagdollMode(false);
  }

  private decorateHead(headMesh: THREE.Mesh, radius: number) {
    // Face eyes & mouth
    const eyeGeom = new THREE.SphereGeometry(radius * 0.16, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    const leftEye = new THREE.Mesh(eyeGeom, eyeMat);
    leftEye.position.set(-radius * 0.35, radius * 0.15, radius * 0.9);
    headMesh.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeom, eyeMat);
    rightEye.position.set(radius * 0.35, radius * 0.15, radius * 0.9);
    headMesh.add(rightEye);

    // Smile / mouth
    const mouthGeom = new THREE.TorusGeometry(radius * 0.22, radius * 0.05, 8, 12, Math.PI);
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const mouth = new THREE.Mesh(mouthGeom, mouthMat);
    mouth.position.set(0, -radius * 0.2, radius * 0.88);
    mouth.rotation.set(0, 0, Math.PI);
    headMesh.add(mouth);

    // Headwear style
    if (this.config.headStyle === 'helmet') {
      const helmetGeom = new THREE.SphereGeometry(radius * 1.15, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
      const helmetMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.6, roughness: 0.3 });
      const helmet = new THREE.Mesh(helmetGeom, helmetMat);
      helmet.position.set(0, radius * 0.1, 0);
      headMesh.add(helmet);
    } else if (this.config.headStyle === 'crown') {
      const crownGeom = new THREE.CylinderGeometry(radius * 0.8, radius * 0.9, radius * 0.4, 6);
      const crownMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
      const crown = new THREE.Mesh(crownGeom, crownMat);
      crown.position.set(0, radius * 1.1, 0);
      headMesh.add(crown);
    } else if (this.config.headStyle === 'astronaut') {
      const astroGeom = new THREE.SphereGeometry(radius * 1.2, 16, 16);
      const astroMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.1 });
      const astro = new THREE.Mesh(astroGeom, astroMat);
      headMesh.add(astro);
    } else if (this.config.headStyle === 'dino') {
      const coneGeom = new THREE.ConeGeometry(radius * 0.2, radius * 0.6, 4);
      const coneMat = new THREE.MeshStandardMaterial({ color: 0x22c55e });
      for (let i = 0; i < 3; i++) {
        const spike = new THREE.Mesh(coneGeom, coneMat);
        spike.position.set(0, radius * 0.8 - i * radius * 0.4, -radius * 0.7);
        spike.rotation.set(-Math.PI * 0.4, 0, 0);
        headMesh.add(spike);
      }
    }
  }

  /**
   * Toggle between animated kinematic state and full dynamic physics ragdoll
   */
  public setRagdollMode(enabled: boolean, impulse?: CANNON.Vec3, initialVelocity?: THREE.Vector3) {
    this.isRagdoll = enabled;

    this.parts.forEach((part, partId) => {
      if (enabled) {
        part.body.type = CANNON.Body.DYNAMIC;
        part.body.allowSleep = false;
        part.body.wakeUp();

        // Inherit previous linear velocity if available
        if (initialVelocity) {
          part.body.velocity.set(initialVelocity.x, initialVelocity.y, initialVelocity.z);
        }

        // Apply impulse focused on core body parts
        if (impulse && (partId === 'torso' || partId === 'pelvis' || partId === 'head')) {
          part.body.applyImpulse(impulse, part.body.position);
        }
      } else {
        part.body.type = CANNON.Body.KINEMATIC;
        part.body.velocity.set(0, 0, 0);
        part.body.angularVelocity.set(0, 0, 0);
      }
    });

    if (enabled) {
      sounds.playBoneCrunch();
    }
  }

  /**
   * Flail / twitch limbs while in ragdoll mode using joystick or keyboard input
   * Allows the player to push, kick, roll, and crawl while down!
   */
  public flail(vector: { x: number; y: number }, isSprinting: boolean = false) {
    if (!this.isRagdoll) return;

    const power = (isSprinting ? 28 : 16) * this.getPhysiqueScale().massScale;
    const lArm = this.parts.get('leftUpperArm');
    const rArm = this.parts.get('rightUpperArm');
    const lLeg = this.parts.get('leftThigh');
    const rLeg = this.parts.get('rightThigh');
    const torso = this.parts.get('torso');
    const head = this.parts.get('head');

    // Apply alternating torque and impulses to simulate frantic flailing
    const time = performance.now() * 0.01;
    const sinT = Math.sin(time);
    const cosT = Math.cos(time);

    if (torso) {
      torso.body.wakeUp();
      torso.body.applyImpulse(
        new CANNON.Vec3(vector.x * power * 0.4, (Math.abs(vector.x) + Math.abs(vector.y)) * power * 0.15, vector.y * power * 0.4),
        torso.body.position
      );
      torso.body.angularVelocity.x += sinT * 2.5;
      torso.body.angularVelocity.z += cosT * 2.5;
    }

    if (lArm && rArm) {
      lArm.body.wakeUp();
      rArm.body.wakeUp();
      lArm.body.applyImpulse(new CANNON.Vec3(sinT * power * 0.5, cosT * power * 0.5, vector.y * power * 0.3), lArm.body.position);
      rArm.body.applyImpulse(new CANNON.Vec3(-sinT * power * 0.5, -cosT * power * 0.5, -vector.y * power * 0.3), rArm.body.position);
    }

    if (lLeg && rLeg) {
      lLeg.body.wakeUp();
      rLeg.body.wakeUp();
      lLeg.body.applyImpulse(new CANNON.Vec3(cosT * power * 0.6, Math.max(0, sinT) * power * 0.4, vector.y * power * 0.5), lLeg.body.position);
      rLeg.body.applyImpulse(new CANNON.Vec3(-cosT * power * 0.6, Math.max(0, -sinT) * power * 0.4, -vector.y * power * 0.5), rLeg.body.position);
    }

    if (head) {
      head.body.wakeUp();
      head.body.angularVelocity.y += sinT * 3;
    }
  }

  /**
   * Spasm / Twitch reaction (hilarious involuntary nerve reaction or ground kick)
   */
  public twitch(upwardForce: number = 35) {
    if (!this.isRagdoll) return;

    sounds.playBoneCrunch();
    this.parts.forEach((part, id) => {
      part.body.wakeUp();
      const randX = (Math.random() - 0.5) * 15;
      const randZ = (Math.random() - 0.5) * 15;
      const kickY = id === 'torso' || id === 'pelvis' || id === 'leftThigh' || id === 'rightThigh' ? upwardForce : upwardForce * 0.5;
      part.body.applyImpulse(new CANNON.Vec3(randX, kickY, randZ), part.body.position);
    });
  }

  /**
   * Apply an explosion or collision force to all body parts with distance falloff
   */
  public applyExplosionImpulse(origin: CANNON.Vec3, force: number = 300, radius: number = 8) {
    this.setRagdollMode(true);
    this.parts.forEach((part) => {
      const distVec = part.body.position.vsub(origin);
      const dist = distVec.length();
      if (dist < radius) {
        distVec.normalize();
        const falloff = 1 - dist / radius;
        const impulse = distVec.scale(force * falloff);
        part.body.applyImpulse(impulse, part.body.position);
      }
    });
  }

  /**
   * Track body part injury and check for instant death conditions
   */
  private handlePartCollision(partId: BodyPartId, impactVelocity: number, _otherBody: CANNON.Body) {
    if (Math.abs(impactVelocity) < 3.5) return;

    const absVel = Math.abs(impactVelocity);
    const partStatus = this.bodyPartsStatus[partId];
    if (!partStatus) return;

    partStatus.impactVelocity = Math.max(partStatus.impactVelocity, absVel);
    const addedDamage = Math.min(absVel * 4.2, 70);
    partStatus.damage = Math.min(partStatus.damage + addedDamage, 100);

    // Update status
    if (partStatus.damage >= 100) {
      partStatus.status = partId === 'head' ? 'lethal' : 'fractured';
    } else if (partStatus.damage >= 65) {
      partStatus.status = 'critical';
    } else if (partStatus.damage >= 40) {
      partStatus.status = 'injured';
    } else if (partStatus.damage >= 18) {
      partStatus.status = 'bruised';
    }

    // High velocity head impact triggers instant lethal casualty!
    if (partId === 'head' && absVel > 13.5) {
      partStatus.status = 'lethal';
      this.isDead = true;
    }

    // Torso or Pelvis catastrophic crush / fall impact
    if ((partId === 'torso' || partId === 'pelvis') && absVel > 20) {
      partStatus.status = 'critical';
      this.isDead = true;
    }

    // Check if total severe fractures across body causes death
    const fracturedCount = Object.values(this.bodyPartsStatus).filter(
      (p) => p.status === 'critical' || p.status === 'fractured' || p.status === 'lethal'
    ).length;
    if (fracturedCount >= 4) {
      this.isDead = true;
    }

    // Trigger sound
    sounds.playImpact(absVel, absVel > 12);
    this.lastImpactTime = performance.now();
  }

  /**
   * Handle high-altitude ground slam when walking/falling off skyscrapers
   */
  public applyGroundSlamImpact(fallSpeed: number): boolean {
    const isLethal = fallSpeed > 22; // ~80+ km/h vertical impact
    this.setRagdollMode(true, new CANNON.Vec3((Math.random() - 0.5) * 8, 4, (Math.random() - 0.5) * 8));

    // Distribute damage
    this.parts.forEach((part, id) => {
      const pStatus = this.bodyPartsStatus[id];
      if (pStatus) {
        pStatus.impactVelocity = fallSpeed;
        if (id === 'leftShin' || id === 'rightShin' || id === 'leftThigh' || id === 'rightThigh' || id === 'pelvis') {
          pStatus.damage = Math.min(100, pStatus.damage + fallSpeed * 3.8);
          pStatus.status = isLethal ? 'critical' : 'fractured';
        } else if (id === 'head' || id === 'torso') {
          pStatus.damage = Math.min(100, pStatus.damage + fallSpeed * 3.2);
          pStatus.status = isLethal ? 'lethal' : 'critical';
        }
      }
    });

    if (isLethal) {
      this.isDead = true;
    }

    sounds.playBoneCrunch();
    sounds.playImpact(fallSpeed, true);
    return isLethal;
  }

  /**
   * Position the ragdoll while in kinematic / animated player control mode
   */
  public updateKinematicPose(
    rootPos: THREE.Vector3,
    yawAngle: number,
    walkPhase: number,
    isGrounded: boolean,
    isRunning: boolean
  ) {
    if (this.isRagdoll) return;

    const scale = this.getPhysiqueScale();
    const cosYaw = Math.cos(yawAngle);
    const sinYaw = Math.sin(yawAngle);

    // Base root is pelvis / torso
    const rootCANNON = new CANNON.Vec3(rootPos.x, rootPos.y + 1.1, rootPos.z);
    const qYaw = new CANNON.Quaternion();
    qYaw.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yawAngle);

    // Procedural walk / sprint swing
    const armSwing = isGrounded ? Math.sin(walkPhase) * (isRunning ? 0.7 : 0.4) : 0.2;
    const legSwing = isGrounded ? Math.sin(walkPhase) * (isRunning ? 0.8 : 0.45) : -0.3;

    // Update Torso
    const torsoPart = this.parts.get('torso')!;
    torsoPart.body.position.set(rootPos.x, rootPos.y + 1.45, rootPos.z);
    torsoPart.body.quaternion.copy(qYaw);

    // Update Pelvis
    const pelvisPart = this.parts.get('pelvis')!;
    pelvisPart.body.position.set(rootPos.x, rootPos.y + 1.1, rootPos.z);
    pelvisPart.body.quaternion.copy(qYaw);

    // Update Head
    const headPart = this.parts.get('head')!;
    headPart.body.position.set(rootPos.x, rootPos.y + 1.95, rootPos.z);
    headPart.body.quaternion.copy(qYaw);

    // Update Arms
    const lUpper = this.parts.get('leftUpperArm')!;
    const rUpper = this.parts.get('rightUpperArm')!;
    const lFore = this.parts.get('leftForearm')!;
    const rFore = this.parts.get('rightForearm')!;

    const leftArmOffset = new THREE.Vector3(-0.35 * scale.sx, 0.38, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);
    const rightArmOffset = new THREE.Vector3(0.35 * scale.sx, 0.38, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);

    lUpper.body.position.set(rootPos.x + leftArmOffset.x, rootPos.y + 1.48, rootPos.z + leftArmOffset.z);
    rUpper.body.position.set(rootPos.x + rightArmOffset.x, rootPos.y + 1.48, rootPos.z + rightArmOffset.z);

    const qLArm = new CANNON.Quaternion();
    qLArm.setFromAxisAngle(new CANNON.Vec3(cosYaw, 0, -sinYaw), -armSwing);
    lUpper.body.quaternion = qYaw.mult(qLArm);

    const qRArm = new CANNON.Quaternion();
    qRArm.setFromAxisAngle(new CANNON.Vec3(cosYaw, 0, -sinYaw), armSwing);
    rUpper.body.quaternion = qYaw.mult(qRArm);

    lFore.body.position.set(rootPos.x + leftArmOffset.x, rootPos.y + 1.2, rootPos.z + leftArmOffset.z);
    rFore.body.position.set(rootPos.x + rightArmOffset.x, rootPos.y + 1.2, rootPos.z + rightArmOffset.z);
    lFore.body.quaternion.copy(lUpper.body.quaternion);
    rFore.body.quaternion.copy(rUpper.body.quaternion);

    // Update Legs
    const lThigh = this.parts.get('leftThigh')!;
    const rThigh = this.parts.get('rightThigh')!;
    const lShin = this.parts.get('leftShin')!;
    const rShin = this.parts.get('rightShin')!;

    const leftLegOffset = new THREE.Vector3(-0.14 * scale.sx, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);
    const rightLegOffset = new THREE.Vector3(0.14 * scale.sx, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yawAngle);

    lThigh.body.position.set(rootPos.x + leftLegOffset.x, rootPos.y + 0.78, rootPos.z + leftLegOffset.z);
    rThigh.body.position.set(rootPos.x + rightLegOffset.x, rootPos.y + 0.78, rootPos.z + rightLegOffset.z);

    const qLLeg = new CANNON.Quaternion();
    qLLeg.setFromAxisAngle(new CANNON.Vec3(cosYaw, 0, -sinYaw), legSwing);
    lThigh.body.quaternion = qYaw.mult(qLLeg);

    const qRLeg = new CANNON.Quaternion();
    qRLeg.setFromAxisAngle(new CANNON.Vec3(cosYaw, 0, -sinYaw), -legSwing);
    rThigh.body.quaternion = qYaw.mult(qRLeg);

    lShin.body.position.set(rootPos.x + leftLegOffset.x, rootPos.y + 0.38, rootPos.z + leftLegOffset.z);
    rShin.body.position.set(rootPos.x + rightLegOffset.x, rootPos.y + 0.38, rootPos.z + rightLegOffset.z);
    lShin.body.quaternion.copy(lThigh.body.quaternion);
    rShin.body.quaternion.copy(rThigh.body.quaternion);
  }

  /**
   * Synchronize Three.js visual meshes with Cannon-es physics bodies & detect stunts
   */
  public updatePhysicsMeshes(): StuntType[] {
    const detectedStunts: StuntType[] = [];

    // Sync mesh transforms from Cannon bodies
    this.parts.forEach((part) => {
      part.mesh.position.copy(part.body.position as any);
      part.mesh.quaternion.copy(part.body.quaternion as any);
    });

    if (this.isRagdoll) {
      const torso = this.parts.get('torso')!;
      const head = this.parts.get('head')!;

      // Calculate 360 flip stunts based on angular motion
      const currentRot = new THREE.Euler().setFromQuaternion(torso.mesh.quaternion);
      const deltaX = Math.abs(currentRot.x - this.previousHeadRotation.x);
      const deltaZ = Math.abs(currentRot.z - this.previousHeadRotation.z);

      this.accumulatedFlipAngleX += deltaX;
      this.accumulatedFlipAngleZ += deltaZ;

      if (this.accumulatedFlipAngleX >= Math.PI * 2) {
        this.accumulatedFlipAngleX -= Math.PI * 2;
        this.consecutiveFlips++;
        const stuntType: StuntType = torso.body.velocity.z > 0 ? 'FRONT_FLIP' : 'BACK_FLIP';
        detectedStunts.push(stuntType);
        sounds.playStunt();
      }

      if (this.accumulatedFlipAngleZ >= Math.PI * 2) {
        this.accumulatedFlipAngleZ -= Math.PI * 2;
        detectedStunts.push('BARREL_ROLL');
        sounds.playStunt();
      }

      // Check high speed stunt
      const currentSpeed = torso.body.velocity.length() * 3.6;
      if (currentSpeed > 90) {
        detectedStunts.push('SPEED_DEMON');
      }

      this.previousHeadRotation.copy(currentRot);
    }

    return detectedStunts;
  }

  /**
   * Get main torso center position
   */
  public getMainPosition(): THREE.Vector3 {
    const torso = this.parts.get('torso');
    if (!torso) return new THREE.Vector3(0, 1, 0);
    return new THREE.Vector3(torso.body.position.x, torso.body.position.y, torso.body.position.z);
  }

  /**
   * Get current ragdoll velocity in km/h
   */
  public getSpeedKmh(): number {
    const torso = this.parts.get('torso');
    if (!torso) return 0;
    return torso.body.velocity.length() * 3.6;
  }

  /**
   * Clean up Cannon bodies and Three meshes
   */
  public dispose() {
    this.constraints.forEach((c) => this.world.removeConstraint(c));
    this.constraints = [];

    this.parts.forEach((part) => {
      this.world.removeBody(part.body);
    });
    this.parts.clear();

    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
  }
}
