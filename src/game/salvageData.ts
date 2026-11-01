import {
  ElementType,
  EnemyKind,
  HullChassis,
  HullUpgrades,
  RarityType,
  SalvagePart,
  ShipLoadout,
  SlotType,
  SynergyRule,
} from './types';

export const ELEMENT_META: Record<
  ElementType,
  {
    name: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    description: string;
  }
> = {
  PLASMA: {
    name: 'Nhiệt Plasma',
    color: '#F97316',
    bgClass: 'bg-orange-500/15',
    textClass: 'text-orange-400',
    borderClass: 'border-orange-500/40',
    description: 'Đạn nhiệt năng sát thương diện rộng và gây cháy giáp cơ khí.',
  },
  VOLT: {
    name: 'Điện Từ Volt',
    color: '#FACC15',
    bgClass: 'bg-amber-400/15',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400/40',
    description: 'Phóng hồ quang điện nhảy chuỗi qua nhiều kẻ địch lân cận.',
  },
  CRYO: {
    name: 'Hàn Băng Cryo',
    color: '#38BDF8',
    bgClass: 'bg-sky-400/15',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/40',
    description: 'Làm chậm tốc độ bay và đóng băng hệ thống thả trứng của gà.',
  },
  LASER: {
    name: 'Quang Tử Laser',
    color: '#10B981',
    bgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/40',
    description: 'Chùm tia vận tốc siêu thanh xuyên thấu hàng dọc đội hình địch.',
  },
};

export const SLOT_LABELS: Record<SlotType, { name: string; short: string; keyHint: string }> = {
  primaryWeapon: { name: 'Pháo Chính (Main Cannon)', short: 'Pháo Chính', keyHint: '1' },
  leftWingModule: { name: 'Cánh Trái (Left Wing)', short: 'Cánh Trái', keyHint: '2' },
  rightWingModule: { name: 'Cánh Phải (Right Wing)', short: 'Cánh Phải', keyHint: '3' },
  reactorCore: { name: 'Lõi Phản Ứng (Reactor Core)', short: 'Lõi Tàu', keyHint: '4' },
};

export const RARITY_META: Record<
  RarityType,
  { label: string; color: string; textClass: string; borderClass: string; multiplier: number }
> = {
  COMMON: {
    label: 'Tiêu Chuẩn',
    color: '#94A3B8',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-600',
    multiplier: 1,
  },
  RARE: {
    label: 'Tinh Chế',
    color: '#38BDF8',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-500/60',
    multiplier: 1.3,
  },
  EPIC: {
    label: 'Cơ Khí Cao Cấp',
    color: '#F59E0B',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-500/70',
    multiplier: 1.65,
  },
  RELIC: {
    label: 'Di Vật Boss',
    color: '#EF4444',
    textClass: 'text-red-400',
    borderClass: 'border-red-500/80',
    multiplier: 2.15,
  },
};

export const HULL_CHASSIS_LIST: HullChassis[] = [
  {
    id: 'VANGUARD',
    name: 'Vanguard MK-IV',
    subtitle: 'Chiến Cơ Cân Bằng · Linh Hoạt',
    baseHp: 110,
    baseShield: 60,
    baseSpeed: 1.0,
    primaryColor: '#38BDF8',
    secondaryColor: '#0284C7',
    passiveDesc: '+15% tốc độ làm mát súng và bán kính hút linh kiện cân bằng.',
  },
  {
    id: 'VALKYRIE',
    name: 'Valkyrie Interceptor',
    subtitle: 'Tiêm Kích Siêu Tốc · Chí Mạng',
    baseHp: 90,
    baseShield: 50,
    baseSpeed: 1.22,
    primaryColor: '#F59E0B',
    secondaryColor: '#D97706',
    passiveDesc: '+20% tốc độ bắn khi ở Vùng Nhiệt Hoàng Kim (75-98% Nhiệt).',
  },
  {
    id: 'TITAN',
    name: 'Aegis Dread-Hull',
    subtitle: 'Pháo Đài Giáp Nặng · Bền Bỉ',
    baseHp: 150,
    baseShield: 95,
    baseSpeed: 0.88,
    primaryColor: '#10B981',
    secondaryColor: '#059669',
    passiveDesc: 'Tự động hồi Khiên nhanh hơn 35% và giảm 20% sát thương va chạm.',
  },
];

export interface PartBlueprint {
  blueprintId: string;
  name: string;
  slot: SlotType;
  element: ElementType;
  baseRarity: RarityType;
  baseDamage: number;
  baseFireRate: number;
  baseShield: number;
  baseCooling: number;
  description: string;
  specialEffect: string;
}

export const PART_BLUEPRINTS: PartBlueprint[] = [
  // PRIMARY WEAPONS
  {
    blueprintId: 'wpn_plasma_blaster',
    name: 'Pháo Kép Ignis-Twin',
    slot: 'primaryWeapon',
    element: 'PLASMA',
    baseRarity: 'COMMON',
    baseDamage: 18,
    baseFireRate: 0.1,
    baseShield: 0,
    baseCooling: 0.05,
    description: 'Bắn chùm đạn cầu lửa nhiệt độ cao tỏa ra theo hình nón.',
    specialEffect: 'Mỗi cấp độ tăng thêm 1 luồng đạn Plasma song song.',
  },
  {
    blueprintId: 'wpn_volt_arc',
    name: 'Pháo Từ Trường Tesla-V',
    slot: 'primaryWeapon',
    element: 'VOLT',
    baseRarity: 'RARE',
    baseDamage: 15,
    baseFireRate: 0.18,
    baseShield: 5,
    baseCooling: 0.08,
    description: 'Phóng đạn điện tích tự động nảy tia sét sang gà đứng cạnh.',
    specialEffect: 'Tia sét nhảy qua tối đa 2-4 mục tiêu ở gần.',
  },
  {
    blueprintId: 'wpn_cryo_shatter',
    name: 'Pháo Tuyết Lưu Boreas',
    slot: 'primaryWeapon',
    element: 'CRYO',
    baseRarity: 'RARE',
    baseDamage: 17,
    baseFireRate: 0.12,
    baseShield: 10,
    baseCooling: 0.2,
    description: 'Bắn mảnh băng sắc nhọn làm đóng băng động cơ của Gà Cơ Khí.',
    specialEffect: 'Làm chậm 40% tốc độ di chuyển và thả trứng của mục tiêu.',
  },
  {
    blueprintId: 'wpn_laser_lance',
    name: 'Trục Quang Tử Hyperion',
    slot: 'primaryWeapon',
    element: 'LASER',
    baseRarity: 'EPIC',
    baseDamage: 22,
    baseFireRate: 0.22,
    baseShield: 0,
    baseCooling: 0.1,
    description: 'Bắn chùm tia photon siêu tốc xuyên qua nhiều hàng kẻ địch.',
    specialEffect: 'Đạn xuyên thấu từ 2 đến 4 mục tiêu trên một đường thẳng.',
  },
  {
    blueprintId: 'wpn_relic_cluckbuster',
    name: 'Siêu Pháo H.E.N.-Omega',
    slot: 'primaryWeapon',
    element: 'PLASMA',
    baseRarity: 'RELIC',
    baseDamage: 32,
    baseFireRate: 0.28,
    baseShield: 20,
    baseCooling: 0.15,
    description: 'Vũ khí thu giữ từ Pháo Đài Gà Máy H.E.N.-9000 với hỏa lực hủy diệt.',
    specialEffect: 'Bắn đồng thời 5 luồng đạn siêu nhiệt kèm sóng xung kích.',
  },

  // LEFT WING MODULES
  {
    blueprintId: 'lwing_plasma_pod',
    name: 'Cánh Tên Lửa Lửa Đỏ',
    slot: 'leftWingModule',
    element: 'PLASMA',
    baseRarity: 'COMMON',
    baseDamage: 10,
    baseFireRate: 0.08,
    baseShield: 10,
    baseCooling: 0,
    description: 'Bệ phóng gắn cánh trái tự động bắn đạn nhiệt hỗ trợ.',
    specialEffect: 'Bắn kèm đạn nhiệt mỗi nhịp khai hỏa.',
  },
  {
    blueprintId: 'lwing_volt_drone',
    name: 'Drone Hộ Vệ Spark-L',
    slot: 'leftWingModule',
    element: 'VOLT',
    baseRarity: 'RARE',
    baseDamage: 12,
    baseFireRate: 0.15,
    baseShield: 15,
    baseCooling: 0.05,
    description: 'Cánh phụ tích hợp Drone phóng hồ quang điện tầm gần.',
    specialEffect: 'Tự động giật sét kẻ địch tiếp cận bên mạn trái.',
  },
  {
    blueprintId: 'lwing_cryo_fin',
    name: 'Cánh Tản Nhiệt Băng Giá',
    slot: 'leftWingModule',
    element: 'CRYO',
    baseRarity: 'RARE',
    baseDamage: 9,
    baseFireRate: 0.1,
    baseShield: 22,
    baseCooling: 0.22,
    description: 'Cánh hợp kim lạnh giúp hạ nhiệt pháo chính và bắn đạn băng.',
    specialEffect: 'Giảm mạnh tốc độ tăng nhiệt khi bắn liên thanh.',
  },
  {
    blueprintId: 'lwing_laser_blade',
    name: 'Cánh Quang Kiếm Emerald',
    slot: 'leftWingModule',
    element: 'LASER',
    baseRarity: 'EPIC',
    baseDamage: 16,
    baseFireRate: 0.18,
    baseShield: 12,
    baseCooling: 0.08,
    description: 'Cánh hội tụ tia cắt photon chuẩn xác vào mục tiêu máu cao.',
    specialEffect: 'Tăng +1 xuyên thấu cho toàn bộ hệ thống vũ khí.',
  },

  // RIGHT WING MODULES
  {
    blueprintId: 'rwing_plasma_mortar',
    name: 'Pháo Phụ Vulcan-R',
    slot: 'rightWingModule',
    element: 'PLASMA',
    baseRarity: 'COMMON',
    baseDamage: 11,
    baseFireRate: 0.08,
    baseShield: 10,
    baseCooling: 0,
    description: 'Tháp pháo gắn cánh phải bắn đạn nổ mảnh sát thương cao.',
    specialEffect: 'Tăng sát thương nổ lên Gà Giáp Sắt.',
  },
  {
    blueprintId: 'rwing_volt_coil',
    name: 'Cuộn Cảm Xung Điện-R',
    slot: 'rightWingModule',
    element: 'VOLT',
    baseRarity: 'RARE',
    baseDamage: 13,
    baseFireRate: 0.16,
    baseShield: 14,
    baseCooling: 0.06,
    description: 'Tạo trường điện từ bên cánh phải, tăng tốc độ đầu đạn.',
    specialEffect: 'Đạn phụ tự động đổi hướng nhẹ về phía kẻ địch.',
  },
  {
    blueprintId: 'rwing_cryo_shield',
    name: 'Cánh Chắn Băng Tinh',
    slot: 'rightWingModule',
    element: 'CRYO',
    baseRarity: 'EPIC',
    baseDamage: 11,
    baseFireRate: 0.1,
    baseShield: 35,
    baseCooling: 0.18,
    description: 'Tạo lớp giáp băng phản xạ trên cánh phải và bắn mảnh băng.',
    specialEffect: 'Tăng mạnh dung lượng Khiên Năng Lượng.',
  },
  {
    blueprintId: 'rwing_laser_prism',
    name: 'Thấu Kính Hội Tụ-R',
    slot: 'rightWingModule',
    element: 'LASER',
    baseRarity: 'EPIC',
    baseDamage: 17,
    baseFireRate: 0.18,
    baseShield: 15,
    baseCooling: 0.1,
    description: 'Khuếch đại chùm tia bên mạn phải thành đạn vận tốc ánh sáng.',
    specialEffect: 'Bắn tia phụ xuyên giáp mọi mục tiêu trên đường bay.',
  },

  // REACTOR CORES
  {
    blueprintId: 'core_plasma_furnace',
    name: 'Lõi Nhiệt Hạch Helios',
    slot: 'reactorCore',
    element: 'PLASMA',
    baseRarity: 'RARE',
    baseDamage: 14,
    baseFireRate: 0.15,
    baseShield: 25,
    baseCooling: 0.1,
    description: 'Chuyển hóa nhiệt lượng dư thừa thành hỏa lực vũ khí trực tiếp.',
    specialEffect: 'Sát thương tăng thêm +25% khi thanh Nhiệt trên 70%.',
  },
  {
    blueprintId: 'core_volt_dynamo',
    name: 'Lõi Từ Trường Dynamo-X',
    slot: 'reactorCore',
    element: 'VOLT',
    baseRarity: 'RARE',
    baseDamage: 8,
    baseFireRate: 0.22,
    baseShield: 30,
    baseCooling: 0.15,
    description: 'Phát xung từ trường mở rộng tầm hút linh kiện Tractor Beam.',
    specialEffect: 'Tăng +60% bán kính hút linh kiện và tốc độ nạp Overdrive.',
  },
  {
    blueprintId: 'core_cryo_zero',
    name: 'Lõi Siêu Dẫn Độ Không',
    slot: 'reactorCore',
    element: 'CRYO',
    baseRarity: 'EPIC',
    baseDamage: 10,
    baseFireRate: 0.12,
    baseShield: 45,
    baseCooling: 0.35,
    description: 'Giữ toàn bộ hệ thống vũ khí ở trạng thái siêu dẫn cực mát.',
    specialEffect: 'Làm mát súng nhanh gấp 1.5 lần và tăng mạnh Khiên.',
  },
  {
    blueprintId: 'core_laser_quantum',
    name: 'Lõi Lượng Tử Tachyon',
    slot: 'reactorCore',
    element: 'LASER',
    baseRarity: 'RELIC',
    baseDamage: 20,
    baseFireRate: 0.25,
    baseShield: 40,
    baseCooling: 0.25,
    description: 'Lõi năng lượng lấy từ Hoàng Đế Gà Máy, đồng bộ mọi tháp pháo.',
    specialEffect: 'Kích hoạt thêm 1 luồng tia lượng tử tự động khóa mục tiêu.',
  },
];

export const SYNERGY_RULES: SynergyRule[] = [
  {
    id: 'syn_plasma_volt',
    name: 'Bão Điện Nhiệt (Tempest Arc)',
    elements: ['PLASMA', 'VOLT'],
    tagline: 'Nhiệt Plasma + Điện Từ Volt',
    description: 'Đạn trúng đích tạo vụ nổ nhiệt đồng thời phóng hồ quang điện dây chuyền qua 3 kẻ địch gần nhất.',
    color: 'from-orange-500 to-amber-300',
    accentHex: '#F59E0B',
  },
  {
    id: 'syn_plasma_cryo',
    name: 'Sốc Nhiệt Lượng Tử (Thermal Shock)',
    elements: ['PLASMA', 'CRYO'],
    tagline: 'Nhiệt Plasma + Hàn Băng Cryo',
    description: 'Sự chênh lệch nhiệt độ cực đại làm giòn giáp cơ khí: Gây thêm +45% sát thương lên kẻ địch đang bị làm chậm.',
    color: 'from-orange-500 to-sky-400',
    accentHex: '#38BDF8',
  },
  {
    id: 'syn_plasma_laser',
    name: 'Pháo Mặt Trời (Solar Lance)',
    elements: ['PLASMA', 'LASER'],
    tagline: 'Nhiệt Plasma + Quang Tử Laser',
    description: 'Hội tụ nhiệt năng vào tia Laser giúp đạn xuyên giáp và để lại vệt lửa đốt cháy mục tiêu theo thời gian.',
    color: 'from-orange-500 to-emerald-400',
    accentHex: '#10B981',
  },
  {
    id: 'syn_volt_cryo',
    name: 'Trường Tĩnh Điện Băng (Cryo-Stasis)',
    elements: ['VOLT', 'CRYO'],
    tagline: 'Điện Từ Volt + Hàn Băng Cryo',
    description: 'Tia sét mang theo hạt băng làm tê liệt vũ khí của gà địch, giảm 50% tần suất rơi trứng nguy hiểm.',
    color: 'from-amber-300 to-sky-400',
    accentHex: '#38BDF8',
  },
  {
    id: 'syn_volt_laser',
    name: 'Lưới Phóng Điện Từ (Railgun Matrix)',
    elements: ['VOLT', 'LASER'],
    tagline: 'Điện Từ Volt + Quang Tử Laser',
    description: 'Gia tốc từ trường biến đạn phụ thành đạn dẫn đường thông minh tự động truy đuổi mục tiêu.',
    color: 'from-amber-300 to-emerald-400',
    accentHex: '#10B981',
  },
  {
    id: 'syn_cryo_laser',
    name: 'Lăng Kính Băng Giá (Prism Shatter)',
    elements: ['CRYO', 'LASER'],
    tagline: 'Hàn Băng Cryo + Quang Tử Laser',
    description: 'Khi tia Laser bắn trúng kẻ địch nhiễm lạnh, nó khúc xạ thành 2 mảnh băng bay chéo sát thương diện rộng.',
    color: 'from-sky-400 to-emerald-400',
    accentHex: '#38BDF8',
  },
];

export interface EnemyProfile {
  kind: EnemyKind;
  name: string;
  role: string;
  baseHp: number;
  armor: number;
  dropChance: number;
  preferredElement: ElementType;
  description: string;
}

export const ENEMY_PROFILES: EnemyProfile[] = [
  {
    kind: 'CHICK_SCOUT',
    name: 'Gà Trinh Sát Cyber-Chick',
    role: 'Đội Hình Xung Kích',
    baseHp: 42,
    armor: 0,
    dropChance: 0.22,
    preferredElement: 'PLASMA',
    description: 'Di chuyển theo đàn lượn sóng, thả trứng năng lượng cơ bản. Thường rơi Mảnh Cơ Khí và Đùi Gà Năng Lượng.',
  },
  {
    kind: 'ARMORED_HEN',
    name: 'Gà Giáp Sắt Cluck-Tank',
    role: 'Thiết Giáp Hạng Nặng',
    baseHp: 115,
    armor: 5,
    dropChance: 0.42,
    preferredElement: 'VOLT',
    description: 'Được bọc mũ sắt và giáp ngực hợp kim. Khi vỡ giáp rất dễ rơi ra Mô-đun Cánh Trái/Phải.',
  },
  {
    kind: 'ROOSTER_JET',
    name: 'Gà Tên Lửa Kamikaze',
    role: 'Đột Kích Phản Lực',
    baseHp: 75,
    armor: 2,
    dropChance: 0.48,
    preferredElement: 'PLASMA',
    description: 'Gắn động cơ tên lửa hai bên cánh, lao xuống tốc độ cao và bắn đạn lông vũ nhiệt năng.',
  },
  {
    kind: 'CRYO_LAYER',
    name: 'Gà Pháo Đài Băng Giá',
    role: 'Kiểm Soát Không Gian',
    baseHp: 95,
    armor: 3,
    dropChance: 0.5,
    preferredElement: 'CRYO',
    description: 'Thả cầu băng nổ chậm trên không trung. Chứa Lõi Siêu Dẫn và Cánh Tản Nhiệt Cryo.',
  },
  {
    kind: 'LASER_COCKATRICE',
    name: 'Gà Mắt Quang Tử',
    role: 'Xạ Thủ Tầm Xa',
    baseHp: 110,
    armor: 4,
    dropChance: 0.55,
    preferredElement: 'LASER',
    description: 'Tích tụ năng lượng ở mỏ để bắn tia quang tử tốc độ cao. Nguồn cung cấp linh kiện Laser quý hiếm.',
  },
  {
    kind: 'BOSS_DREADNOUGHT',
    name: 'Pháo Đài H.E.N.-9000',
    role: 'Trùm Khu Vực (Wave 3, 9...)',
    baseHp: 1800,
    armor: 8,
    dropChance: 1.0,
    preferredElement: 'PLASMA',
    description: 'Cỗ máy chiến tranh khổng lồ với 2 Cánh Pháo Phụ có thể bị bắn rời để rớt ngay Linh Kiện Cấp Cao giữa trận!',
  },
  {
    kind: 'BOSS_EMPEROR',
    name: 'Hoàng Đế Cluck-Tron Prime',
    role: 'Trùm Tối Thượng (Wave 6, 12...)',
    baseHp: 3200,
    armor: 12,
    dropChance: 1.0,
    preferredElement: 'LASER',
    description: 'Thủ lĩnh tối cao của binh đoàn Gà Vũ Trụ. Sở hữu Lõi Lượng Tử và 4 chế độ tấn công liên hoàn.',
  },
];

let partCounter = 100;

export function createPartFromBlueprint(
  blueprint: PartBlueprint,
  tier = 1,
  rarityOverride?: RarityType
): SalvagePart {
  partCounter += 1;
  const rarity = rarityOverride || blueprint.baseRarity;
  const rarityMult = RARITY_META[rarity].multiplier;
  const tierMult = 1 + (tier - 1) * 0.28;
  const scale = rarityMult * tierMult;

  return {
    id: `part_${Date.now()}_${partCounter}`,
    blueprintId: blueprint.blueprintId,
    name: blueprint.name,
    slot: blueprint.slot,
    element: blueprint.element,
    rarity,
    tier,
    damageBonus: Math.round(blueprint.baseDamage * scale),
    fireRateBonus: Number((blueprint.baseFireRate * (1 + (tier - 1) * 0.15)).toFixed(2)),
    shieldBonus: Math.round(blueprint.baseShield * scale),
    coolingBonus: Number((blueprint.baseCooling * (1 + (tier - 1) * 0.12)).toFixed(2)),
    description: blueprint.description,
    specialEffect: blueprint.specialEffect,
  };
}

export function createStarterLoadout(): ShipLoadout {
  const starterGun = PART_BLUEPRINTS.find((b) => b.blueprintId === 'wpn_plasma_blaster')!;
  const starterLeft = PART_BLUEPRINTS.find((b) => b.blueprintId === 'lwing_volt_drone')!;
  return {
    primaryWeapon: createPartFromBlueprint(starterGun, 1, 'COMMON'),
    leftWingModule: createPartFromBlueprint(starterLeft, 1, 'COMMON'),
    rightWingModule: null,
    reactorCore: null,
  };
}

export function generateRandomSalvageDrop(wave: number, forceRelic = false): SalvagePart {
  const pool = forceRelic
    ? PART_BLUEPRINTS.filter((b) => b.baseRarity === 'RELIC' || b.baseRarity === 'EPIC')
    : PART_BLUEPRINTS.filter((b) => b.baseRarity !== 'RELIC');

  const chosen = pool[Math.floor(Math.random() * pool.length)] || PART_BLUEPRINTS[0];
  const tier = Math.min(5, Math.max(1, Math.floor((wave + 1) / 2)));

  let rarity: RarityType = chosen.baseRarity;
  const roll = Math.random();
  if (forceRelic) {
    rarity = chosen.baseRarity === 'RELIC' ? 'RELIC' : 'EPIC';
  } else if (roll < 0.08 + wave * 0.02) {
    rarity = 'EPIC';
  } else if (roll < 0.35 + wave * 0.03) {
    rarity = 'RARE';
  } else {
    rarity = 'COMMON';
  }

  return createPartFromBlueprint(chosen, tier, rarity);
}

export function getActiveSynergies(loadout: ShipLoadout): SynergyRule[] {
  const equippedElements = new Set<ElementType>();
  if (loadout.primaryWeapon) equippedElements.add(loadout.primaryWeapon.element);
  if (loadout.leftWingModule) equippedElements.add(loadout.leftWingModule.element);
  if (loadout.rightWingModule) equippedElements.add(loadout.rightWingModule.element);
  if (loadout.reactorCore) equippedElements.add(loadout.reactorCore.element);

  return SYNERGY_RULES.filter(
    (rule) => equippedElements.has(rule.elements[0]) && equippedElements.has(rule.elements[1])
  );
}

export function computeShipMetrics(
  chassis: HullChassis,
  loadout: ShipLoadout,
  upgrades: HullUpgrades
) {
  const parts = [
    loadout.primaryWeapon,
    loadout.leftWingModule,
    loadout.rightWingModule,
    loadout.reactorCore,
  ].filter(Boolean) as SalvagePart[];

  const totalDamage = parts.reduce((acc, p) => acc + p.damageBonus, 0);
  const totalFireRateBonus = parts.reduce((acc, p) => acc + p.fireRateBonus, 0);
  const totalShieldBonus = parts.reduce((acc, p) => acc + p.shieldBonus, 0);
  const totalCoolingBonus = parts.reduce((acc, p) => acc + p.coolingBonus, 0);

  const maxHp = chassis.baseHp + (upgrades.hullLevel - 1) * 25;
  const maxShield = chassis.baseShield + totalShieldBonus + (upgrades.shieldLevel - 1) * 20;
  const tractorRadius = 115 + (upgrades.tractorLevel - 1) * 35 + (loadout.reactorCore?.element === 'VOLT' ? 55 : 0);
  const coolingRate =
    26 *
    (1 + totalCoolingBonus + (upgrades.coolingLevel - 1) * 0.15) *
    (chassis.id === 'VANGUARD' ? 1.15 : 1);

  return {
    totalDamage,
    fireIntervalMs: Math.max(75, Math.round(195 / (1 + totalFireRateBonus))),
    maxHp,
    maxShield,
    tractorRadius,
    coolingRate,
    activeSynergies: getActiveSynergies(loadout),
  };
}

export function computeSalvageScrapValue(part: SalvagePart): number {
  const rarityMult = RARITY_META[part.rarity].multiplier;
  return Math.round((18 + part.tier * 10) * rarityMult);
}

const RARITY_ORDER: RarityType[] = ['COMMON', 'RARE', 'EPIC', 'RELIC'];

export function previewFusionResult(
  partA: SalvagePart,
  partB: SalvagePart
): SalvagePart {
  // Bonus tier jump if both parts share the same element AND same slot
  const isResonant = partA.slot === partB.slot && partA.element === partB.element;
  const baseMaxTier = Math.max(partA.tier, partB.tier);
  const targetTier = Math.min(5, baseMaxTier + 1);

  const idxA = RARITY_ORDER.indexOf(partA.rarity);
  const idxB = RARITY_ORDER.indexOf(partB.rarity);
  const maxRarityIdx = Math.max(idxA, idxB);
  const nextRarityIdx = Math.min(
    RARITY_ORDER.length - 1,
    maxRarityIdx + (isResonant || idxA === idxB ? 1 : 0)
  );
  const nextRarity = RARITY_ORDER[Math.max(1, nextRarityIdx)];

  const blueprint =
    PART_BLUEPRINTS.find((b) => b.blueprintId === partA.blueprintId) ||
    PART_BLUEPRINTS[0];

  const rarityMult = RARITY_META[nextRarity].multiplier;
  const tierMult = 1 + (targetTier - 1) * 0.28 + (isResonant ? 0.1 : 0);
  const scale = rarityMult * tierMult;

  return {
    id: `preview_${partA.id}_${partB.id}`,
    blueprintId: blueprint.blueprintId,
    name: blueprint.name,
    slot: blueprint.slot,
    element: blueprint.element,
    rarity: nextRarity,
    tier: targetTier,
    damageBonus: Math.round(blueprint.baseDamage * scale),
    fireRateBonus: Number(
      (blueprint.baseFireRate * (1 + (targetTier - 1) * 0.15)).toFixed(2)
    ),
    shieldBonus: Math.round(blueprint.baseShield * scale),
    coolingBonus: Number(
      (blueprint.baseCooling * (1 + (targetTier - 1) * 0.12)).toFixed(2)
    ),
    description: blueprint.description,
    specialEffect: blueprint.specialEffect,
  };
}

