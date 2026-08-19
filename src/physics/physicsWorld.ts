/**
 * Physics World & Stage Environment Manager
 * Spawns and simulates 3D gimmicks, moving trains, wrecking balls, TNT explosions,
 * Mega Bombs, Twisting Tornados, solid obstacle collisions, and physics LOD.
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GimmickType, StageDefinition, StageObjectDef } from '../types/game';
import { sounds } from '../audio/soundEffects';
import { ArticulatedRagdoll } from './ragdoll';

export interface InteractiveEntity {
  id: string;
  type: GimmickType;
  body: CANNON.Body;
  mesh: THREE.Mesh | THREE.Group;
  initialPos: THREE.Vector3;
  halfExtents?: THREE.Vector3;
  radius?: number;
  height?: number;
  isSolid?: boolean;
  update?: (delta: number, time: number) => void;
  onCollideWithPlayer?: (impactSpeed: number, playerPartBody: CANNON.Body) => void;
  isDestructible?: boolean;
  isDestroyed?: boolean;
  customData?: any;
}

export class StagePhysicsWorld {
  public world: CANNON.World;
  public scene: THREE.Scene;
  public entities: InteractiveEntity[] = [];
  public debrisList: { body: CANNON.Body; mesh: THREE.Mesh; life: number }[] = [];
  public shockwaves: { mesh: THREE.Mesh; scale: number; maxScale: number; life: number; maxLife: number }[] = [];
  public tornados: { entity: InteractiveEntity; rings: THREE.Mesh[]; particles: THREE.Points; particlePositions: Float32Array; height: number; radius: number }[] = [];

  // Callbacks
  public onDestruction?: (points: number, type: string) => void;
  public onDeathTrigger?: (tag: string, message: string) => void;
  public onComboTrigger?: (label: string, bonus: number) => void;
  public onGoalReached?: () => void;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -18.0, 0), // Juicy, snappy physics gravity
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    (this.world.solver as CANNON.GSSolver).iterations = 10;
    this.world.defaultContactMaterial.friction = 0.4;
    this.world.defaultContactMaterial.restitution = 0.25;

    // Ground plane
    this.createGround();
  }

  private groundMesh: THREE.Group | null = null;

  private createGround(groundColorHex: number = 0x1e293b, _theme: string = 'CITY') {
    if (this.groundMesh) {
      this.scene.remove(this.groundMesh);
      this.groundMesh = null;
    }

    const groundGroup = new THREE.Group();

    // 1. Massive Ground Collision Plane (Cannon.js)
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      collisionFilterGroup: 2,
      collisionFilterMask: -1,
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    (groundBody as any).userData = { isMainGround: true };
    this.world.addBody(groundBody);

    // 2. Base Asphalt / Ground Mesh (1000m x 1000m)
    const groundGeom = new THREE.PlaneGeometry(1000, 1000, 40, 40);
    const groundMat = new THREE.MeshStandardMaterial({
      color: groundColorHex,
      roughness: 0.85,
      metalness: 0.15,
    });
    const baseMesh = new THREE.Mesh(groundGeom, groundMat);
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.receiveShadow = true;
    groundGroup.add(baseMesh);

    // 3. City Street / Road & Grid Markings
    const gridHelper = new THREE.GridHelper(1000, 100, 0x475569, 0x334155);
    gridHelper.position.y = 0.05;
    groundGroup.add(gridHelper);

    // Roadway Lane Striping along main progression axis (Z axis from -100 to 300)
    const roadGeom = new THREE.PlaneGeometry(24, 600);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.9,
    });
    const roadMesh = new THREE.Mesh(roadGeom, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0.02, 100);
    roadMesh.receiveShadow = true;
    groundGroup.add(roadMesh);

    // Yellow Center Road Markings
    for (let z = -80; z <= 300; z += 16) {
      const stripeGeom = new THREE.PlaneGeometry(0.8, 8);
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
      const stripe = new THREE.Mesh(stripeGeom, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.04, z);
      groundGroup.add(stripe);
    }

    this.scene.add(groundGroup);
    this.groundMesh = groundGroup;
  }

  /**
   * Find the highest solid walking platform below the given coordinates
   */
  public getGroundHeightAt(x: number, z: number, currentY: number): { height: number; entity?: InteractiveEntity } {
    let highestGround = 0.1;
    let groundEntity: InteractiveEntity | undefined = undefined;

    for (const ent of this.entities) {
      if (ent.isDestroyed) continue;

      if (
        ent.type === 'DESTRUCTIBLE_PILLAR' ||
        ent.type === 'CONVEYOR_BELT' ||
        ent.type === 'GOAL_PAD' ||
        ent.type === 'TRAMPOLINE' ||
        ent.type === 'SPRING_PAD' ||
        ent.type === 'DESTRUCTIBLE_CRATE' ||
        ent.type === 'PINBALL_FLIPPER'
      ) {
        const bp = ent.body.position;
        const hx = ent.halfExtents ? ent.halfExtents.x + 0.35 : 2;
        const hz = ent.halfExtents ? ent.halfExtents.z + 0.35 : 2;
        const hy = ent.halfExtents ? ent.halfExtents.y : 1;
        const topY = bp.y + hy;

        if (Math.abs(x - bp.x) <= hx && Math.abs(z - bp.z) <= hz) {
          if (currentY >= topY - 1.8 && topY > highestGround) {
            highestGround = topY;
            groundEntity = ent;
          }
        }
      }
    }

    return { height: highestGround, entity: groundEntity };
  }

  public loadStage(stage: StageDefinition) {
    this.clear();
    const gColor = stage.groundColor ? parseInt(stage.groundColor.replace('#', '0x'), 16) : 0x1e293b;
    this.createGround(gColor, stage.theme);

    stage.objects.forEach((objDef) => {
      this.spawnStageObject(objDef);
    });
  }

  public spawnStageObject(def: StageObjectDef) {
    const [px, py, pz] = def.position;
    const [sx, sy, sz] = def.scale || [1, 1, 1];
    const [rx, ry, rz] = def.rotation || [0, 0, 0];
    const colorHex = def.color ? parseInt(def.color.replace('#', '0x'), 16) : 0x94a3b8;

    switch (def.type) {
      // 1. MEGA BOMB / TNT DYNAMITE
      case 'BOMB': {
        const group = new THREE.Group();

        // Bomb sphere shell
        const bombGeom = new THREE.SphereGeometry(sx * 0.5, 20, 20);
        const bombMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.9,
          roughness: 0.25,
        });
        const bombMesh = new THREE.Mesh(bombGeom, bombMat);
        bombMesh.castShadow = true;
        group.add(bombMesh);

        // Gold fuse nozzle on top
        const capGeom = new THREE.CylinderGeometry(sx * 0.15, sx * 0.2, sy * 0.25, 12);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8 });
        const capMesh = new THREE.Mesh(capGeom, capMat);
        capMesh.position.y = sx * 0.5 + sy * 0.1;
        group.add(capMesh);

        // Warning Hazard Red Band around middle
        const bandGeom = new THREE.TorusGeometry(sx * 0.51, 0.08, 8, 24);
        const bandMat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 0.6,
        });
        const bandMesh = new THREE.Mesh(bandGeom, bandMat);
        bandMesh.rotation.x = Math.PI / 2;
        group.add(bandMesh);

        // Sparkling fuse tip
        const sparkGeom = new THREE.SphereGeometry(0.12, 8, 8);
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const sparkMesh = new THREE.Mesh(sparkGeom, sparkMat);
        sparkMesh.position.set(0, sx * 0.5 + sy * 0.25, 0);
        group.add(sparkMesh);

        group.position.set(px, py, pz);
        this.scene.add(group);

        const body = new CANNON.Body({
          mass: 20,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Sphere(sx * 0.5),
          collisionFilterGroup: 2,
          collisionFilterMask: -1,
        });
        (body as any).userData = { gimmickType: 'BOMB' };
        this.world.addBody(body);

        let tickTimer = 0;
        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          radius: sx * 0.5,
          isSolid: true,
          isDestructible: true,
          update: (delta) => {
            tickTimer += delta;
            sparkMesh.visible = Math.sin(tickTimer * 25) > 0;
            bandMat.emissiveIntensity = 0.5 + Math.sin(tickTimer * 8) * 0.5;
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            if (!entity.isDestroyed) {
              this.explodeBomb(entity, playerPart);
            }
          },
        };
        this.entities.push(entity);
        break;
      }

      // 2. TORNADO / VORTEX FUNNEL
      case 'TORNADO': {
        const group = new THREE.Group();
        const tornadoHeight = sy || 35;
        const tornadoRadius = sx || 12;

        // Multi-layered wind rings
        const rings: THREE.Mesh[] = [];
        const ringCount = 8;
        for (let i = 0; i < ringCount; i++) {
          const ratio = i / (ringCount - 1);
          const r = 2.0 + ratio * (tornadoRadius - 2.0);
          const rGeom = new THREE.TorusGeometry(r, 0.4 + ratio * 0.6, 6, 24);
          const rMat = new THREE.MeshStandardMaterial({
            color: colorHex || 0x38bdf8,
            transparent: true,
            opacity: 0.35 + ratio * 0.25,
            emissive: colorHex || 0x0284c7,
            emissiveIntensity: 0.3,
            roughness: 0.2,
          });
          const rMesh = new THREE.Mesh(rGeom, rMat);
          rMesh.rotation.x = Math.PI / 2;
          rMesh.position.y = ratio * tornadoHeight;
          group.add(rMesh);
          rings.push(rMesh);
        }

        // Swirling dust particle system
        const particleCount = 120;
        const particleGeom = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const particleData: { angle: number; heightRatio: number; speed: number; dist: number }[] = [];

        for (let i = 0; i < particleCount; i++) {
          const hRatio = Math.random();
          const angle = Math.random() * Math.PI * 2;
          const dist = 1.5 + hRatio * (tornadoRadius - 1.5);
          positions[i * 3] = Math.cos(angle) * dist;
          positions[i * 3 + 1] = hRatio * tornadoHeight;
          positions[i * 3 + 2] = Math.sin(angle) * dist;
          particleData.push({
            angle,
            heightRatio: hRatio,
            speed: 3.5 + Math.random() * 4.5,
            dist,
          });
        }
        particleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particleMat = new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.8,
          transparent: true,
          opacity: 0.7,
        });
        const particles = new THREE.Points(particleGeom, particleMat);
        group.add(particles);

        group.position.set(px, py, pz);
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py + tornadoHeight * 0.5, pz),
          shape: new CANNON.Cylinder(tornadoRadius * 0.5, 2, tornadoHeight, 8),
          isTrigger: true,
        });
        (body as any).userData = { gimmickType: 'TORNADO' };
        this.world.addBody(body);

        let tornadoTime = 0;
        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          radius: tornadoRadius,
          height: tornadoHeight,
          update: (delta) => {
            tornadoTime += delta;
            // Rotate rings with differential vortex speeds
            rings.forEach((r, idx) => {
              r.rotation.z += delta * (5.0 + idx * 1.5);
              r.position.x = Math.sin(tornadoTime * 3 + idx) * (0.3 + idx * 0.15);
              r.position.z = Math.cos(tornadoTime * 3 + idx) * (0.3 + idx * 0.15);
            });

            // Update particle vortex positions
            const posAttr = particleGeom.attributes.position as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            for (let i = 0; i < particleCount; i++) {
              const p = particleData[i];
              p.angle += delta * p.speed;
              p.heightRatio += delta * 0.4;
              if (p.heightRatio > 1.0) {
                p.heightRatio = 0;
              }
              const currentR = 1.5 + p.heightRatio * (tornadoRadius - 1.5);
              arr[i * 3] = Math.cos(p.angle) * currentR;
              arr[i * 3 + 1] = p.heightRatio * tornadoHeight;
              arr[i * 3 + 2] = Math.sin(p.angle) * currentR;
            }
            posAttr.needsUpdate = true;
          },
        };
        this.entities.push(entity);
        this.tornados.push({
          entity,
          rings,
          particles,
          particlePositions: positions,
          height: tornadoHeight,
          radius: tornadoRadius,
        });
        break;
      }

      case 'LAUNCHER_CANNON': {
        const group = new THREE.Group();
        const barrelGeom = new THREE.CylinderGeometry(sx * 0.5, sx * 0.7, sz, 16);
        const barrelMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.8, roughness: 0.2 });
        const barrelMesh = new THREE.Mesh(barrelGeom, barrelMat);
        barrelMesh.rotation.x = Math.PI / 2;
        barrelMesh.castShadow = true;
        group.add(barrelMesh);
        group.position.set(px, py, pz);
        group.rotation.set(rx, ry, rz);
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Sphere(Math.max(sx, sy)),
          isTrigger: true,
        });
        (body as any).userData = { gimmickType: 'LAUNCHER_CANNON' };
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          radius: Math.max(sx, sy) * 0.8,
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playCannon();
            const launchDir = new CANNON.Vec3(0, 0.65, 1).unit();
            if (def.rotation) {
              const q = new CANNON.Quaternion();
              q.setFromEuler(rx, ry, rz);
              launchDir.copy(q.vmult(new CANNON.Vec3(0, 0.4, 1)).unit());
            }
            playerPart.velocity.set(launchDir.x * 45, launchDir.y * 55, launchDir.z * 65);
            this.onComboTrigger?.('CANNON BLAST-OFF!', 1200);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'PINBALL_BUMPER': {
        const group = new THREE.Group();
        const baseGeom = new THREE.CylinderGeometry(sx * 0.5, sx * 0.6, sy, 24);
        const capGeom = new THREE.SphereGeometry(sx * 0.52, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
        const bumperMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.4,
          metalness: 0.6,
          roughness: 0.2,
        });
        const baseMesh = new THREE.Mesh(baseGeom, bumperMat);
        const capMesh = new THREE.Mesh(capGeom, bumperMat);
        capMesh.position.y = sy * 0.5;
        group.add(baseMesh, capMesh);
        group.position.set(px, py, pz);
        group.castShadow = true;
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Sphere(sx * 0.6),
        });
        (body as any).userData = { gimmickType: 'PINBALL_BUMPER' };
        this.world.addBody(body);

        let bumpScale = 1.0;
        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          radius: sx * 0.6,
          isSolid: true,
          update: (delta) => {
            if (bumpScale > 1.0) {
              bumpScale = Math.max(1.0, bumpScale - delta * 4);
              group.scale.set(bumpScale, bumpScale, bumpScale);
            }
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playPinballBumper();
            bumpScale = 1.4;
            const dir = playerPart.position.vsub(body.position);
            dir.y = Math.max(dir.y, 0.4);
            dir.normalize();
            playerPart.velocity.set(dir.x * 35, Math.max(dir.y * 38, 22), dir.z * 35);
            this.onComboTrigger?.('PINBALL DING!', 800);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'TRAMPOLINE':
      case 'SPRING_PAD': {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({
          color: colorHex,
          metalness: 0.3,
          roughness: 0.4,
          emissive: colorHex,
          emissiveIntensity: 0.2,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        (body as any).userData = { gimmickType: def.type };
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playBounce();
            playerPart.velocity.y = Math.max(playerPart.velocity.y * -1.4, def.type === 'TRAMPOLINE' ? 40 : 30);
            this.onComboTrigger?.('SUPER BOUNCE!', 500);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'EXPLOSIVE_BARREL': {
        const geom = new THREE.CylinderGeometry(sx * 0.5, sx * 0.5, sy, 16);
        const mat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          mass: 25,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sx * 0.5)),
        });
        (body as any).userData = { gimmickType: 'EXPLOSIVE_BARREL' };
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sx * 0.5),
          isSolid: true,
          isDestructible: true,
          onCollideWithPlayer: (speed, _playerPart) => {
            if (!entity.isDestroyed && Math.abs(speed) > 3.5) {
              this.explodeBarrel(entity);
            }
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'SPEED_TRAIN': {
        const group = new THREE.Group();
        const trainGeom = new THREE.BoxGeometry(sx, sy, sz);
        const trainMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.8, roughness: 0.2 });
        const trainMesh = new THREE.Mesh(trainGeom, trainMat);
        trainMesh.castShadow = true;
        group.add(trainMesh);

        const lightGeom = new THREE.SphereGeometry(0.6, 12, 12);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const light = new THREE.Mesh(lightGeom, lightMat);
        light.position.set(0, 0, sz * 0.5 + 0.1);
        group.add(light);

        group.position.set(px, py, pz);
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.KINEMATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        (body as any).userData = { gimmickType: 'SPEED_TRAIN' };
        this.world.addBody(body);

        const trainSpeed = 45;
        const minZ = pz - 80;
        const maxZ = pz + 80;

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          update: (delta) => {
            let nextZ = body.position.z + trainSpeed * delta;
            if (nextZ > maxZ) nextZ = minZ;
            else if (nextZ < minZ) nextZ = maxZ;
            body.position.z = nextZ;
            group.position.z = nextZ;
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playImpact(50, true);
            playerPart.velocity.set((Math.random() - 0.5) * 20, 35, 65);
            this.onDeathTrigger?.('TRAIN', '{PLAYER} was obliterated by the 200 km/h Bullet Train.');
            this.onComboTrigger?.('TRAIN WRECK SURVIVOR!', 2500);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'SPEED_CAR': {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7, roughness: 0.3 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.castShadow = true;
        mesh.position.set(px, py, pz);
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.KINEMATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        (body as any).userData = { gimmickType: 'SPEED_CAR' };
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          update: (delta) => {
            let nextX = body.position.x + 18 * delta;
            if (nextX > 40) nextX = -40;
            body.position.x = nextX;
            mesh.position.x = nextX;
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playImpact(30, true);
            playerPart.velocity.set(22, 28, (Math.random() - 0.5) * 15);
            this.onComboTrigger?.('HOOD HIT-AND-RUN!', 1200);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'SWINGING_WRECKING_BALL': {
        const group = new THREE.Group();
        const ballGeom = new THREE.SphereGeometry(sx * 0.5, 24, 24);
        const ballMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.2 });
        const ballMesh = new THREE.Mesh(ballGeom, ballMat);
        ballMesh.castShadow = true;

        const chainGeom = new THREE.CylinderGeometry(0.1, 0.1, 14, 8);
        const chainMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 });
        const chainMesh = new THREE.Mesh(chainGeom, chainMat);
        chainMesh.position.y = 7;

        group.add(ballMesh, chainMesh);
        group.position.set(px, py, pz);
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.KINEMATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Sphere(sx * 0.5),
        });
        (body as any).userData = { gimmickType: 'SWINGING_WRECKING_BALL' };
        this.world.addBody(body);

        let swingAngle = 0;
        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          radius: sx * 0.5,
          isSolid: true,
          update: (delta) => {
            swingAngle += delta * 2.2;
            const offsetX = Math.sin(swingAngle) * 12;
            const offsetY = -Math.cos(swingAngle) * 2;
            body.position.set(px + offsetX, py + offsetY, pz);
            group.position.copy(body.position as any);
            group.rotation.z = Math.sin(swingAngle) * 0.7;
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            sounds.playImpact(45, true);
            playerPart.velocity.set(Math.cos(swingAngle) * 35, 30, (Math.random() - 0.5) * 20);
            this.onDeathTrigger?.('CRUSH', '{PLAYER} was flattened by a 20-ton wrecking ball.');
            this.onComboTrigger?.('WRECKING BALL SMACK!', 1800);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'SUPER_FAN': {
        const geom = new THREE.CylinderGeometry(sx * 0.5, sx * 0.5, sy, 16);
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.6, roughness: 0.3 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sx * 0.5)),
          isTrigger: true,
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sx * 0.5),
          update: (_delta, time) => {
            mesh.rotation.y = time * 6;
          },
          onCollideWithPlayer: (_speed, playerPart) => {
            playerPart.velocity.y = 48;
            this.onComboTrigger?.('UPWARD JET BLAST!', 600);
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'LAVA_ZONE': {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xff2200,
          emissiveIntensity: 0.8,
          roughness: 0.1,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
          isTrigger: true,
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          onCollideWithPlayer: () => {
            sounds.playExplosion();
            this.onDeathTrigger?.('LAVA', '{PLAYER} tried to swim in 1,200°C molten magma.');
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'GLASS_WINDOW': {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xa5f3fc,
          transparent: true,
          opacity: 0.45,
          roughness: 0.1,
          metalness: 0.9,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          isDestructible: true,
          onCollideWithPlayer: (speed, playerPart) => {
            if (!entity.isDestroyed && Math.abs(speed) > 4) {
              entity.isDestroyed = true;
              sounds.playGlassShatter();
              this.shatterGlass(entity, playerPart.velocity);
              this.onDestruction?.(800, 'Skyscraper Glass Window');
              this.onComboTrigger?.('GLASS SHATTER!', 900);
            }
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'DESTRUCTIBLE_CRATE': {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          mass: 30,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          isDestructible: true,
          onCollideWithPlayer: (speed) => {
            if (!entity.isDestroyed && Math.abs(speed) > 8) {
              entity.isDestroyed = true;
              sounds.playImpact(speed, true);
              this.shatterCrate(entity);
              this.onDestruction?.(400, 'Wooden Crate');
            }
          },
        };
        this.entities.push(entity);
        break;
      }

      case 'GOAL_PAD': {
        const group = new THREE.Group();
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x15803d,
          emissiveIntensity: 0.4,
          roughness: 0.3,
        });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        const beaconGeom = new THREE.CylinderGeometry(0.8, 0.8, 30, 16);
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.35 });
        const beacon = new THREE.Mesh(beaconGeom, beaconMat);
        beacon.position.y = 15;
        group.add(beacon);

        group.position.set(px, py, pz);
        this.scene.add(group);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py + sy * 0.5 + 1.5, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.6, 2, sz * 0.6)),
          isTrigger: true,
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh: group,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
          onCollideWithPlayer: () => {
            this.onGoalReached?.();
          },
        };
        this.entities.push(entity);
        break;
      }

      default: {
        const geom = new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6, metalness: 0.2 });
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        const body = new CANNON.Body({
          type: CANNON.Body.STATIC,
          position: new CANNON.Vec3(px, py, pz),
          shape: new CANNON.Box(new CANNON.Vec3(sx * 0.5, sy * 0.5, sz * 0.5)),
        });
        this.world.addBody(body);

        const entity: InteractiveEntity = {
          id: def.id,
          type: def.type,
          body,
          mesh,
          initialPos: new THREE.Vector3(px, py, pz),
          halfExtents: new THREE.Vector3(sx * 0.5, sy * 0.5, sz * 0.5),
          isSolid: true,
        };
        this.entities.push(entity);
        break;
      }
    }
  }

  /**
   * Explodes a Bomb or TNT crate with fireball mesh, dynamic shrapnel, and massive radial push
   */
  public explodeBomb(entity: InteractiveEntity, originPart?: CANNON.Body) {
    if (entity.isDestroyed) return;
    entity.isDestroyed = true;

    sounds.playBombExplosion();
    this.world.removeBody(entity.body);
    this.scene.remove(entity.mesh);

    const origin = entity.body.position;

    // 1. Spawning glowing fireball shockwave sphere
    const shockGeom = new THREE.SphereGeometry(1, 16, 16);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
    });
    const shockMesh = new THREE.Mesh(shockGeom, shockMat);
    shockMesh.position.set(origin.x, origin.y, origin.z);
    this.scene.add(shockMesh);
    this.shockwaves.push({
      mesh: shockMesh,
      scale: 1,
      maxScale: 18,
      life: 0.6,
      maxLife: 0.6,
    });

    // 2. Radial explosive force to all entities & dynamic debris
    this.entities.forEach((other) => {
      if (other.id === entity.id || other.isDestroyed) return;
      const d = other.body.position.vsub(origin);
      const dist = d.length();
      if (dist < 20) {
        if (other.body.type === CANNON.Body.DYNAMIC) {
          d.normalize();
          d.y = Math.max(d.y, 0.4);
          other.body.applyImpulse(d.scale(600 * (1 - dist / 20)), other.body.position);
        }
        // Chain react nearby barrels/bombs
        if (other.type === 'EXPLOSIVE_BARREL' || other.type === 'BOMB') {
          setTimeout(() => {
            if (other.type === 'BOMB') this.explodeBomb(other);
            else this.explodeBarrel(other);
          }, 120);
        }
      }
    });

    // 3. If ragdoll part triggered or near, launch with supersonic blast!
    if (originPart) {
      const pDir = originPart.position.vsub(origin);
      pDir.y = Math.max(pDir.y, 0.6);
      pDir.normalize();
      originPart.velocity.set(pDir.x * 55, Math.max(pDir.y * 65, 35), pDir.z * 55);
    }

    this.onDestruction?.(2500, 'Mega Bomb Detonated');
    this.onComboTrigger?.('MEGA BOMB DETONATION!', 2500);

    // 4. Spawn 12 fiery dynamic shrapnel chunks
    for (let i = 0; i < 12; i++) {
      const debGeom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const debMat = new THREE.MeshStandardMaterial({
        color: Math.random() > 0.5 ? 0xef4444 : 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.6,
      });
      const debMesh = new THREE.Mesh(debGeom, debMat);
      this.scene.add(debMesh);

      const debBody = new CANNON.Body({
        mass: 3,
        position: new CANNON.Vec3(
          origin.x + (Math.random() - 0.5) * 2,
          origin.y + (Math.random() - 0.5) * 2,
          origin.z + (Math.random() - 0.5) * 2
        ),
        shape: new CANNON.Box(new CANNON.Vec3(0.25, 0.25, 0.25)),
      });
      debBody.velocity.set(
        (Math.random() - 0.5) * 45,
        Math.random() * 35 + 15,
        (Math.random() - 0.5) * 45
      );
      this.world.addBody(debBody);
      this.debrisList.push({ body: debBody, mesh: debMesh, life: 3.5 });
    }
  }

  private explodeBarrel(entity: InteractiveEntity) {
    sounds.playExplosion();
    this.world.removeBody(entity.body);
    this.scene.remove(entity.mesh);

    const origin = entity.body.position;
    this.entities.forEach((other) => {
      if (other.body.type === CANNON.Body.DYNAMIC) {
        const d = other.body.position.vsub(origin);
        if (d.length() < 12) {
          d.normalize();
          other.body.applyImpulse(d.scale(400), other.body.position);
        }
      }
    });

    this.onDestruction?.(1500, 'Explosive TNT Barrel');
    this.onComboTrigger?.('BARREL EXPLOSION DETONATED!', 1500);

    for (let i = 0; i < 6; i++) {
      const debrisGeom = new THREE.BoxGeometry(0.4, 0.4, 0.4);
      const debrisMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
      const debrisMesh = new THREE.Mesh(debrisGeom, debrisMat);
      this.scene.add(debrisMesh);

      const debrisBody = new CANNON.Body({
        mass: 2,
        position: new CANNON.Vec3(
          origin.x + (Math.random() - 0.5) * 2,
          origin.y + (Math.random() - 0.5) * 2,
          origin.z + (Math.random() - 0.5) * 2
        ),
        shape: new CANNON.Box(new CANNON.Vec3(0.2, 0.2, 0.2)),
      });
      debrisBody.velocity.set((Math.random() - 0.5) * 30, Math.random() * 25 + 10, (Math.random() - 0.5) * 30);
      this.world.addBody(debrisBody);
      this.debrisList.push({ body: debrisBody, mesh: debrisMesh, life: 3.5 });
    }
  }

  private shatterGlass(entity: InteractiveEntity, impactVel: CANNON.Vec3) {
    this.world.removeBody(entity.body);
    this.scene.remove(entity.mesh);

    const origin = entity.body.position;
    for (let i = 0; i < 10; i++) {
      const shardGeom = new THREE.BoxGeometry(0.8, 0.8, 0.1);
      const shardMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.5,
        roughness: 0.1,
      });
      const shardMesh = new THREE.Mesh(shardGeom, shardMat);
      this.scene.add(shardMesh);

      const shardBody = new CANNON.Body({
        mass: 1,
        position: new CANNON.Vec3(
          origin.x + (Math.random() - 0.5) * 4,
          origin.y + (Math.random() - 0.5) * 4,
          origin.z + (Math.random() - 0.5) * 0.5
        ),
        shape: new CANNON.Box(new CANNON.Vec3(0.4, 0.4, 0.05)),
      });
      shardBody.velocity.set(
        impactVel.x * 0.5 + (Math.random() - 0.5) * 15,
        impactVel.y * 0.5 + Math.random() * 10,
        impactVel.z * 0.5 + (Math.random() - 0.5) * 15
      );
      this.world.addBody(shardBody);
      this.debrisList.push({ body: shardBody, mesh: shardMesh, life: 4.0 });
    }
  }

  private shatterCrate(entity: InteractiveEntity) {
    this.world.removeBody(entity.body);
    this.scene.remove(entity.mesh);

    const origin = entity.body.position;
    for (let i = 0; i < 4; i++) {
      const pGeom = new THREE.BoxGeometry(0.8, 0.8, 0.8);
      const pMat = new THREE.MeshStandardMaterial({ color: 0xb45309 });
      const pMesh = new THREE.Mesh(pGeom, pMat);
      this.scene.add(pMesh);

      const pBody = new CANNON.Body({
        mass: 3,
        position: new CANNON.Vec3(
          origin.x + (Math.random() - 0.5) * 1.5,
          origin.y + (Math.random() - 0.5) * 1.5,
          origin.z + (Math.random() - 0.5) * 1.5
        ),
        shape: new CANNON.Box(new CANNON.Vec3(0.4, 0.4, 0.4)),
      });
      pBody.velocity.set((Math.random() - 0.5) * 15, Math.random() * 12 + 5, (Math.random() - 0.5) * 15);
      this.world.addBody(pBody);
      this.debrisList.push({ body: pBody, mesh: pMesh, life: 3.0 });
    }
  }

  /**
   * Robust Collision Resolver for Animated (Non-Ragdoll) Player Movement
   * Prevents walking through walls/obstacles and triggers interactive hazards/gimmicks!
   */
  public resolvePlayerCollisions(
    playerPos: THREE.Vector3,
    onTriggerRagdoll: (impulseVel?: THREE.Vector3, stuntName?: string) => void
  ) {
    const playerRadius = 0.55;
    const playerHeight = 1.8;
    const pYMin = playerPos.y;
    const pYMax = playerPos.y + playerHeight;

    for (const ent of this.entities) {
      if (ent.isDestroyed) continue;

      const ep = ent.body.position;

      // 1. TORNADO SUCTION (Interactive Vortex)
      if (ent.type === 'TORNADO') {
        const tHeight = ent.height || 35;
        const tRadius = ent.radius || 12;
        const dx = playerPos.x - ep.x;
        const dz = playerPos.z - ep.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < tRadius && playerPos.y >= ep.y - 4 && playerPos.y <= ep.y + tHeight + 5) {
          sounds.playTornadoWhirl();
          // Trigger ragdoll and suck player violently into tornado vortex
          const inwardX = -dx / Math.max(dist, 0.1);
          const inwardZ = -dz / Math.max(dist, 0.1);
          const spinX = -inwardZ * 25;
          const spinZ = inwardX * 25;
          onTriggerRagdoll(new THREE.Vector3(spinX + inwardX * 15, 38, spinZ + inwardZ * 15), 'TORNADO RIDE!');
          this.onComboTrigger?.('CAUGHT IN THE TORNADO!', 2000);
          return;
        }
      }

      // 2. BOMB COLLISION (Detonate on touch)
      if (ent.type === 'BOMB') {
        const bRadius = ent.radius || 1.0;
        const dx = playerPos.x - ep.x;
        const dy = (playerPos.y + 0.8) - ep.y;
        const dz = playerPos.z - ep.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < bRadius + playerRadius) {
          this.explodeBomb(ent);
          const blastDir = new THREE.Vector3(dx, Math.max(dy, 0.5), dz).normalize();
          onTriggerRagdoll(blastDir.multiplyScalar(45), 'BOMB BLAST DISASTER!');
          return;
        }
      }

      // 3. MOVING HAZARDS (Speed Train, Speed Car, Wrecking Ball, Lava)
      if (ent.type === 'SPEED_TRAIN' || ent.type === 'SPEED_CAR' || ent.type === 'SWINGING_WRECKING_BALL') {
        const hx = ent.halfExtents ? ent.halfExtents.x + playerRadius : (ent.radius || 2) + playerRadius;
        const hy = ent.halfExtents ? ent.halfExtents.y + 0.5 : (ent.radius || 2);
        const hz = ent.halfExtents ? ent.halfExtents.z + playerRadius : (ent.radius || 2) + playerRadius;

        if (
          Math.abs(playerPos.x - ep.x) < hx &&
          Math.abs((playerPos.y + 0.8) - ep.y) < hy &&
          Math.abs(playerPos.z - ep.z) < hz
        ) {
          sounds.playImpact(40, true);
          const impact = new THREE.Vector3(
            (Math.random() - 0.5) * 25,
            32,
            ent.type === 'SPEED_TRAIN' ? 55 : (Math.random() - 0.5) * 30
          );
          onTriggerRagdoll(impact, `${ent.type.replace('_', ' ')} CRASH!`);
          return;
        }
      }

      // 4. PINBALL BUMPER
      if (ent.type === 'PINBALL_BUMPER') {
        const bRadius = (ent.radius || 2) + playerRadius;
        const dx = playerPos.x - ep.x;
        const dz = playerPos.z - ep.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < bRadius && playerPos.y >= ep.y - 1.5 && playerPos.y <= ep.y + 3) {
          sounds.playPinballBumper();
          const repelDir = new THREE.Vector3(dx / Math.max(dist, 0.1), 0.7, dz / Math.max(dist, 0.1)).normalize();
          onTriggerRagdoll(repelDir.multiplyScalar(32), 'PINBALL BUMPER SMACK!');
          this.onComboTrigger?.('PINBALL DING!', 800);
          return;
        }
      }

      // 5. SOLID OBSTACLES (Walls, Pillars, Crates, Goal, Platforms)
      if (ent.isSolid && ent.halfExtents) {
        const hx = ent.halfExtents.x + playerRadius;
        const hy = ent.halfExtents.y;
        const hz = ent.halfExtents.z + playerRadius;

        // Check if player Y-range intersects the obstacle's Y-range
        const entMinY = ep.y - hy;
        const entMaxY = ep.y + hy;
        const yOverlap = pYMax > entMinY && pYMin < entMaxY - 0.2; // Exclude walking on top

        if (yOverlap) {
          const dx = playerPos.x - ep.x;
          const dz = playerPos.z - ep.z;

          if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
            // Push player outside obstacle on shortest penetration axis
            const penX = hx - Math.abs(dx);
            const penZ = hz - Math.abs(dz);

            if (penX < penZ) {
              playerPos.x = ep.x + Math.sign(dx) * hx;
            } else {
              playerPos.z = ep.z + Math.sign(dz) * hz;
            }
          }
        }
      }
    }
  }

  /**
   * Continuous Proximity & Gimmick Forces for Active Ragdoll Limbs
   */
  public updateRagdollInteractions(ragdoll: ArticulatedRagdoll, delta: number) {
    if (!ragdoll || !ragdoll.isRagdoll) return;

    const parts = Array.from(ragdoll.parts.values());

    for (const ent of this.entities) {
      if (ent.isDestroyed) continue;
      const ep = ent.body.position;

      // 1. TORNADO VORTEX FORCES ON RAGDOLL
      if (ent.type === 'TORNADO') {
        const tHeight = ent.height || 35;
        const tRadius = ent.radius || 12;

        parts.forEach((part) => {
          const bp = part.body.position;
          const dx = bp.x - ep.x;
          const dz = bp.z - ep.z;
          const dist = Math.sqrt(dx * dx + dz * dz);

          if (dist < tRadius + 2 && bp.y >= ep.y - 2 && bp.y <= ep.y + tHeight + 10) {
            // Inward suction force
            const inward = new CANNON.Vec3(-dx / Math.max(dist, 0.1), 0, -dz / Math.max(dist, 0.1));
            // Tangential rotational swirl force
            const tangent = new CANNON.Vec3(-inward.z, 0, inward.x);
            // Upward anti-gravity draft force
            const heightRatio = Math.min(Math.max((bp.y - ep.y) / tHeight, 0), 1);
            const upwardLift = (1.0 - heightRatio * 0.4) * 45;

            const pullStrength = (1.0 - dist / (tRadius + 2)) * 30;
            const swirlStrength = 35;

            part.body.velocity.x += (inward.x * pullStrength + tangent.x * swirlStrength) * delta;
            part.body.velocity.z += (inward.z * pullStrength + tangent.z * swirlStrength) * delta;
            part.body.velocity.y += (upwardLift - part.body.velocity.y * 0.3) * delta * 2.5;

            // Limbs twitch frantically in the wind
            part.body.angularVelocity.set(
              (Math.random() - 0.5) * 15,
              18,
              (Math.random() - 0.5) * 15
            );
          }
        });
      }

      // 2. BOMB PROXIMITY TRIGGER ON RAGDOLL
      if (ent.type === 'BOMB') {
        const bRadius = ent.radius || 1.0;
        for (const part of parts) {
          const bp = part.body.position;
          const d = bp.vsub(ep);
          if (d.length() < bRadius + 0.6) {
            this.explodeBomb(ent, part.body);
            break;
          }
        }
      }

      // 3. PINBALL BUMPER PROXIMITY ON RAGDOLL
      if (ent.type === 'PINBALL_BUMPER') {
        const bRadius = (ent.radius || 2) + 0.6;
        for (const part of parts) {
          const bp = part.body.position;
          const dx = bp.x - ep.x;
          const dz = bp.z - ep.z;
          const dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < bRadius && bp.y >= ep.y - 1 && bp.y <= ep.y + 3) {
            ent.onCollideWithPlayer?.(25, part.body);
            break;
          }
        }
      }

      // 4. TRAMPOLINE ON RAGDOLL
      if (ent.type === 'TRAMPOLINE' || ent.type === 'SPRING_PAD') {
        const hx = ent.halfExtents ? ent.halfExtents.x + 0.5 : 3;
        const hz = ent.halfExtents ? ent.halfExtents.z + 0.5 : 3;
        const topY = ep.y + (ent.halfExtents ? ent.halfExtents.y : 0.5);

        for (const part of parts) {
          const bp = part.body.position;
          if (Math.abs(bp.x - ep.x) < hx && Math.abs(bp.z - ep.z) < hz && Math.abs(bp.y - topY) < 1.2) {
            if (part.body.velocity.y < 0) {
              ent.onCollideWithPlayer?.(part.body.velocity.y, part.body);
              break;
            }
          }
        }
      }
    }
  }

  public update(delta: number, time: number, playerPos: THREE.Vector3) {
    // Step Cannon physics
    this.world.step(1 / 60, delta, 3);

    // Update interactive entities & sync meshes
    for (let i = 0; i < this.entities.length; i++) {
      const ent = this.entities[i];
      if (ent.update) {
        ent.update(delta, time);
      }
      if (ent.body.type === CANNON.Body.DYNAMIC) {
        ent.mesh.position.copy(ent.body.position as any);
        ent.mesh.quaternion.copy(ent.body.quaternion as any);
      }

      // Physics LOD: Sleep bodies that are far from player
      const distSq = ent.body.position.distanceSquared(playerPos as any);
      if (distSq > 160 * 160 && ent.body.type === CANNON.Body.DYNAMIC && ent.body.sleepState !== CANNON.Body.SLEEPING) {
        ent.body.sleep();
      }
    }

    // Update expanding shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= delta;
      const progress = 1 - sw.life / sw.maxLife;
      sw.scale = 1 + progress * sw.maxScale;
      sw.mesh.scale.set(sw.scale, sw.scale, sw.scale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (sw.life / sw.maxLife) * 0.8;

      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
    }

    // Update Debris life & cleanup
    for (let i = this.debrisList.length - 1; i >= 0; i--) {
      const deb = this.debrisList[i];
      deb.life -= delta;
      deb.mesh.position.copy(deb.body.position as any);
      deb.mesh.quaternion.copy(deb.body.quaternion as any);

      if (deb.life <= 0) {
        this.world.removeBody(deb.body);
        this.scene.remove(deb.mesh);
        this.debrisList.splice(i, 1);
      }
    }
  }

  public clear() {
    this.entities.forEach((ent) => {
      this.world.removeBody(ent.body);
      this.scene.remove(ent.mesh);
    });
    this.entities = [];

    this.debrisList.forEach((deb) => {
      this.world.removeBody(deb.body);
      this.scene.remove(deb.mesh);
    });
    this.debrisList = [];

    this.shockwaves.forEach((sw) => {
      this.scene.remove(sw.mesh);
    });
    this.shockwaves = [];
    this.tornados = [];
  }
}
