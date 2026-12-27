export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'HANGAR_UPGRADE'
  | 'WAVE_SUMMARY'
  | 'GAME_OVER'
  | 'VICTORY';

export type SlotType =
  | 'primaryWeapon'
  | 'leftWingModule'
  | 'rightWingModule'
  | 'reactorCore';

export type ElementType = 'PLASMA' | 'VOLT' | 'CRYO' | 'LASER';

export type RarityType = 'COMMON' | 'RARE' | 'EPIC' | 'RELIC';

export interface SalvagePart {
  id: string;
  blueprintId: string;
  name: string;
  slot: SlotType;
  element: ElementType;
  rarity: RarityType;
  tier: number; // 1 to 5
  damageBonus: number;
  fireRateBonus: number; // percentage e.g. 0.15 = +15%
  shieldBonus: number;
  coolingBonus: number;
  description: string;
  specialEffect: string;
}

export interface ShipLoadout {
  primaryWeapon: SalvagePart;
  leftWingModule: SalvagePart | null;
  rightWingModule: SalvagePart | null;
  reactorCore: SalvagePart | null;
}

export interface SynergyRule {
  id: string;
  name: string;
  elements: [ElementType, ElementType];
  tagline: string;
  description: string;
  color: string;
  accentHex: string;
}

export interface HullUpgrades {
  hullLevel: number;      // Increases max HP
  shieldLevel: number;    // Increases max Shield & regen rate
  tractorLevel: number;   // Increases magnetic tractor beam radius & pull speed
  coolingLevel: number;   // Decreases weapon heat buildup & boosts Overdrive duration
}

export type HullChassisId = 'VANGUARD' | 'VALKYRIE' | 'TITAN';

export interface HullChassis {
  id: HullChassisId;
  name: string;
  subtitle: string;
  baseHp: number;
  baseShield: number;
  baseSpeed: number;
  primaryColor: string;
  secondaryColor: string;
  passiveDesc: string;
}

export type EnemyKind =
  | 'CHICK_SCOUT'
  | 'ARMORED_HEN'
  | 'ROOSTER_JET'
  | 'CRYO_LAYER'
  | 'LASER_COCKATRICE'
  | 'BOSS_DREADNOUGHT'
  | 'BOSS_EMPEROR';

export interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  isBoss: boolean;
  phase: number;
  shootTimer: number;
  animPhase: number;
  slowTimer: number;
  burnTimer: number;
  hitFlash: number;
  diveState?: 'FORMATION' | 'TELEGRAPH' | 'DIVING' | 'RETURNING';
  diveTimer?: number;
  diveTargetX?: number;
  diveTargetY?: number;
  leftWingHp?: number;
  rightWingHp?: number;
  formationStyle?:
    | 'V_SPEARHEAD'
    | 'PINCER_ORBIT'
    | 'GALACTIC_RING'
    | 'FORTRESS_PHALANX'
    | 'SINE_CONVOY';
  orbitAngle?: number;
  orbitRadius?: number;
  orbitCenterX?: number;
  orbitCenterY?: number;
  orbitDir?: number;
  sniperChargeTimer?: number;
  sniperTargetX?: number;
  sniperTargetY?: number;
  shieldLinked?: boolean;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  element: ElementType;
  isEnemy: boolean;
  pierce: number;
  homing: boolean;
  chainCount: number;
  splitOnHit: boolean;
  thermalShock: boolean;
  color: string;
  secondaryColor?: string;
  empowered?: boolean;
  trail?: TrailPoint[];
  phase?: number;
  kind?: 'EGG' | 'LASER_EGG' | 'BOSS_LANCE' | 'FEATHER_MISSILE' | 'CRYO_GLOBE' | 'PLAYER_SHOT';
}

export type DropKind = 'SALVAGE_PART' | 'DRUMSTICK' | 'SCRAP_CORE' | 'OVERDRIVE_CELL';

export interface FloatingDrop {
  id: string;
  kind: DropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  part?: SalvagePart;
  scrapAmount?: number;
  healAmount?: number;
  life: number;
  maxLife: number;
  magnetized: boolean;
}

export type ParticleKind = 'ORB' | 'STREAK' | 'SHARD' | 'SPARK';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  kind?: ParticleKind;
  rotation?: number;
  vRot?: number;
  text?: string;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
  hexagonal?: boolean;
}

export interface MuzzleFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
  angle: number;
}

export interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  wave: number;
  scrap: number;
  chickensDefeated: number;
  partsSalvaged: number;
  synergiesTriggered: number;
}
