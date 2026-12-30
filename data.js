/* 重庆动物园智能交互平台 - 数据层
 * 导览图点位与坐标来自重庆动物园官网导览图，历史与特色资料来自官网及重庆市城市管理局公开资料。
 */

const CATEGORIES = {
  land: {
    key: 'land',
    label: '陆生动物',
    en: 'Terrestrial',
    color: '#d9773c',
    soft: '#fff1e6',
    anim: 'walk',
    highlights: ['观察动物的行走、觅食与社群行为', '关注不同物种的栖息环境与适应特征', '适合亲子科普与长时间驻足观察']
  },
  water: {
    key: 'water',
    label: '水生动物',
    en: 'Aquatic',
    color: '#2f8fc0',
    soft: '#e8f6fd',
    anim: 'fish',
    highlights: ['从栈道观察水鸟', '比较不同水鸟的取食方式', '注意文明观赏，不投喂、不惊扰']
  },
  amphibian: {
    key: 'amphibian',
    label: '两栖爬行',
    en: 'Amphibian & Reptile',
    color: '#7a63ad',
    soft: '#f1edfa',
    anim: 'frog',
    highlights: ['了解变温动物的生存策略', '观察蜕皮、伪装与冬眠等自然行为', '室内展馆请勿使用闪光灯']
  },
  bird: {
    key: 'bird',
    label: '鸟禽类',
    en: 'Birds',
    color: '#3f8f63',
    soft: '#e9f6ee',
    anim: 'bird',
    highlights: ['观察飞行、涉水、攀援与鸣叫行为', '认识湿地、林地与 open aviary 生态', '坚持不靠近、不打扰、不投喂']
  },
  service: {
    key: 'service',
    label: '服务配套',
    en: 'Service',
    color: '#7c8794',
    soft: '#f0f3f6',
    anim: 'walk',
    highlights: ['提供游园服务与休憩支持', '帮助规划路线与理解园区空间', '以实际现场开放情况为准']
  }
};

/* 重点点位专属内容；未列出的点位使用分类默认说明。 */
const CUSTOM = {
  xmg: {
    tag: '明星物种',
    desc: '熊猫馆是重庆动物园最具代表性的场馆之一，位于东二门入园后的核心位置。白色圆馆与深色屋顶掩映在竹丛中，馆前设有生态型户外运动场，可观察大熊猫的进食、攀爬与嬉戏。',
    highlights: ['重庆是全国最早饲养大熊猫的城市动物园之一', '馆舍在1960年熊猫洞基础上于1989年重建', '上午与下午活动时段更容易看到进食行为', '馆后成片竹林与馆前运动场共同还原山野栖居环境'],
    history: '1960年开始饲养大熊猫；1989年在原熊猫洞基础上重新设计修建，形成生态型熊猫馆。'
  },
  xmyc: {
    tag: '户外运动场',
    desc: '熊猫馆门前的户外运动场以原木栖架、滑梯、吊床、轮胎秋千与攀爬梯组成，模拟大熊猫在野外的攀爬与探索行为。木平台上常能看到大熊猫休息、进食，是观察其灵活攀援姿态的最佳位置。',
    highlights: ['原木平台、爬梯与滑梯构成多层活动空间', '轮胎秋千与吊床是丰容玩具，锻炼平衡与探索能力', '背景竹丛与林木遮阴，贴近大熊猫的自然栖息环境', '安静观看、不投喂、不敲击围栏'],
    history: ''
  },
  xxm: {
    tag: '珍稀动物',
    desc: '小熊猫馆紧邻熊猫馆区域，展示的小熊猫与大熊猫名称相近但属于不同物种。它们善于攀爬，尾巴带有环纹，是深受游客喜爱的珍稀动物。',
    highlights: ['注意区分“小熊猫”与“浣熊”', '善于在树枝与平台间活动', '重庆动物园也是小熊猫繁殖基地之一'],
    history: ''
  },
  hs: {
    tag: '园标象征',
    desc: '虎山位于园区中心地带，是重庆动物园猛兽区的标志性点位。这里曾饲养展出华南虎、东北虎与孟加拉白虎，虎也是重庆动物园的园标形象。',
    highlights: ['1956年开始饲养繁殖华南虎', '虎山依地形设计，便于观察领地行为', '虎象征勇敢、力量与向前决心'],
    history: '1956年开始饲养繁殖华南虎；2007年后参与华南虎圈养种群复壮工程。'
  },
  jyg: {
    tag: '园林经典',
    desc: '金鱼馆建成于1962年，被誉为“园中之园”。曲廊、碧湖、翠竹与观鱼长廊相结合，是园林建筑与动物展示融合的经典案例，也是游客喜爱的打卡点。',
    highlights: ['1962年竣工，属早期市级重点建设工程', '2017年获评“重庆公园最美景点”', '馆内展出金鱼、热带鱼等多个品种'],
    history: '1962年建成；其设计开创了动物场馆中功能、观赏与园林绿化结合的先例。'
  },
  lxpxdwg: {
    tag: '自然适应',
    desc: '两栖爬行动物馆展示蛇、蜥蜴、龟、鳄与大鲵等物种。馆区林木葱郁、平湖驳岸，适合观察变温动物如何借助环境调节体温与行为节律。',
    highlights: ['可观察娃娃鱼、黄金蟒、鳄鱼等特色物种', '理解变温动物与恒温动物的差异', '室内参观请勿使用闪光灯或大声喧哗'],
    history: ''
  },
  lyl: {
    tag: '生态鸟园',
    desc: '鸟语林始建于2002年，2019年升级改造后重新开放。作为生态型开放式鸟类展区，它打破传统笼舍观赏方式，让人与鸟在更接近自然的环境中相遇。',
    highlights: ['开放式生态鸟舍，强调人鸟同乐', '可观察孔雀、金刚鹦鹉、金雕等鸟类', '游园时坚持不靠近、不打扰、不投喂'],
    history: '2002年始建；2019年升级改造后重新开放。'
  },
  sqh: {
    tag: '湿地景观',
    desc: '水禽湖是园区重要的水体景观，也是游禽、涉禽观察的核心区域。湖面、小岛、曲桥与景亭相连，呈现山城动物园中难得的开阔水景。',
    highlights: ['可观察天鹅、灰雁、鹈鹕等水鸟', '理解湿地生态与鸟类栖息的关系', '沿湖游览视野开阔，适合慢行'],
    history: ''
  },
  yq: {
    tag: '鸟类行为',
    desc: '游禽展示区主要观察善于游泳与浮水的鸟类。它们在水中觅食、理羽和集群活动，是理解鸟类脚蹼结构与水面适应性的直观课堂。',
    highlights: ['观察游泳、潜水与集群行为', '比较游禽与涉禽的喙、腿差异', '保持距离，避免惊扰'],
    history: ''
  },
  sq: {
    tag: '鸟类行为',
    desc: '涉禽区展示适应浅水与滩涂环境的鸟类，它们通常具有较长的腿和喙，适合在浅水中行走觅食。',
    highlights: ['长腿便于在浅水中行走', '长喙适合捕食鱼虾与水生昆虫', '与水禽湖景观相互呼应'],
    history: ''
  },
  ywy: {
    tag: '鸣叫与色彩',
    desc: '鹦鹉苑以色彩鲜艳、善于鸣叫和模仿的鹦鹉类为主。这里适合观察鸟喙力量、攀爬能力与丰富的羽色变化。',
    highlights: ['观察鹦鹉用喙取食与攀爬', '注意不同鹦鹉的体型与羽色差异', '请勿投喂或敲击玻璃'],
    history: ''
  },
  mq: {
    tag: '猛禽观察',
    desc: '猛禽区展示鹰、隼等肉食性鸟类。锋利的喙、爪与敏锐视觉，是它们适应捕猎生活的重要特征。',
    highlights: ['观察锐利视觉与钩状喙', '理解猛禽在食物链中的角色', '保持安静，减少动物应激'],
    history: ''
  },
  cjl: {
    tag: '高个子明星',
    desc: '长颈鹿馆是草食动物区的人气点位。长颈鹿凭借修长脖颈取食高处树叶，是理解动物形态与食性适应关系的经典案例。',
    highlights: ['观察长颈鹿取食高处枝叶', '了解其特殊循环系统与血压适应', '适合与斑马、羚羊等区域联动参观'],
    history: ''
  },
  dx: {
    tag: '大型草食',
    desc: '象馆展示亚洲象等大型草食动物。象具有长鼻、厚皮与复杂的社会行为，是草食动物区最有观察厚度的点位之一。',
    highlights: ['观察象鼻取食、饮水与触摸行为', '了解象群的社会结构与记忆能力', '重庆动物园珍稀动物包括亚洲象'],
    history: ''
  },
  hg: {
    tag: '灵长类',
    desc: '猴馆展示多种灵长类动物。灵长类具有灵活的四肢、较强的学习能力与复杂的社群关系，是儿童科普和动物行为观察的热门点位。',
    highlights: ['观察梳理、玩耍与等级行为', '比较不同猴类的面部与尾长特征', '请勿投喂，保持安全距离'],
    history: ''
  },
  xxg: {
    tag: '灵长类',
    desc: '猩猩馆展示类人猿动物。它们与人类亲缘关系较近，具有较强的工具使用与情绪表达能力。',
    highlights: ['观察手部操作与工具使用行为', '理解类人猿与猴类的区别', '保持安静，尊重动物福利'],
    history: ''
  },
  kptyzx: {
    tag: '科普空间',
    desc: '科普体验中心是园区开展自然教育、动物知识讲解与互动活动的重要空间，适合在游园途中停留学习。',
    highlights: ['适合亲子与研学活动', '将观察体验转化为系统知识', '具体活动以现场安排为准'],
    history: ''
  },
  dem: {
    tag: '推荐入口',
    desc: '东二门是最靠近熊猫馆的入口之一。从这里入园，可优先前往熊猫馆，再串联小熊猫、草食动物区与两栖爬行动物馆。',
    highlights: ['熊猫馆优先游览的便捷入口', '提供游客服务与行李寄存参考', '适合首次来园游客'],
    history: ''
  },
  dym: {
    tag: '园区入口',
    desc: '东一门位于园区东侧，靠近鸟语林与儿童科普乐园区域，适合从鸟禽观察或亲子游乐方向开始游览。',
    highlights: ['靠近鸟语林与儿童科普乐园', '适合鸟禽主题线路', '出入以现场管理为准'],
    history: ''
  },
  thx: {
    tag: '山城水系',
    desc: '桃花溪贯穿园区并流向长江，是重庆动物园重要的自然与人文景观。溪谷、步道与绿化共同塑造了园区“山城绿肺”的气质。',
    highlights: ['理解动物园依山傍水的空间格局', '观察溪流与园区道路的关系', '沿溪慢行适合休憩与拍照'],
    history: ''
  },
  xl: {
    tag: '大型草食',
    desc: '犀牛馆以砂石墙面与深色双坡瓦顶构成低矮厚实的馆舍，馆前设有泥浴场与原木围栏。犀牛喜欢在泥浆中打滚降温、驱赶蚊虫，厚重的皮肤与头部的双角是它最鲜明的外形特征。',
    highlights: ['观察犀牛在泥浴场打滚降温的习性', '对比前后两支角的长度与着生位置', '厚实皮肤褶皱能帮助散热与防御', '馆舍保留树荫与草地，尽量贴近原生环境'],
    history: ''
  },
  hm: {
    tag: '水岸巨兽',
    desc: '河马馆由石质池沿围合出一方碧绿水池，池后叠石与热带绿植营造出河岸氛围。河马白天多把身体泡在水里，只露出背部、眼睛和小耳朵，偶尔浮出水面换气、张嘴打哈欠。',
    highlights: ['河马皮肤会分泌“红色汗液”，起到防晒与抑菌作用', '耳朵、眼睛与鼻孔集中在头顶，便于半潜水观察四周', '张嘴动作并非攻击，常是威吓或打哈欠', '请勿向水池投掷食物或杂物'],
    history: ''
  },
  lake: {
    tag: '水景湖',
    desc: '沿湖岸栈道看天鹅、鹈鹕、火烈鸟和白鹭。',
    highlights: ['观察水鸟的喙与足', '留意岩滩与浅水区'],
    history: ''
  },
  httd: {
    tag: '晨雾湿地',
    desc: '鹤汀湿地把浅滩、草甸、花带与林带浓缩在一处水岸：乳白色晨雾在林间缓缓流动，白色鹤类或立于草甸理羽，或低头觅食，或振翅掠过水面，构成沙盘中最富诗意的湿地画面。',
    highlights: ['长腿长喙适合在浅水中涉行觅食', '晨雾系统模拟湿地清晨的湿润微气候', '草甸花带与芦苇为鸟类提供隐蔽与食物', '保持安静，避免惊扰正在觅食的涉禽'],
    history: ''
  }
};

/* 智能游览平台导览图点位：id, 名称, 英文名, 分类, 横坐标%, 纵坐标%, 动画类型, 标签 */
const RAW_HOTSPOTS = [
  ['mp', '苗圃', 'Nursery Garden', 'service', 16.88, 23.82],
  ['xm', '西门', 'West Gate', 'service', 7.25, 30.0],
  ['slpszx', '饲料配送中心', 'Feed Distribution Center', 'service', 20.13, 23.45],
  ['hg', '猴馆', 'Monkeys', 'land', 18.5, 29.64],
  ['kadwq', '可爱动物区', 'Area for Lovely Animals', 'land', 27.88, 29.27],
  ['xxg', '猩猩馆', 'Orangutans', 'land', 21.63, 29.27],
  ['x', '熊山', 'Bears', 'land', 31.0, 30.0],
  ['hs', '虎山', 'Tigers', 'land', 33.5, 33.82],
  ['jshg', '金丝猴馆', 'Golden Snub-nosed Monkeys', 'land', 24.75, 29.09],
  ['yws', '燕窝山', "Bird's Nest Hill", 'bird', 61.13, 24.55],
  ['s', '狮馆', 'Lions', 'land', 34.13, 37.64],
  ['b', '豹馆', 'Leopards', 'land', 34.25, 41.45],
  ['hsyjl', '酒楼', 'Restaurant', 'service', 12.81, 42.73],
  ['ths', '桃花山', 'Peach Blossom Hill', 'service', 18.75, 73.64],
  ['ly', '鹿苑', 'Deers', 'land', 27.81, 62.73],
  ['kptyzx', '科普体验中心', 'Science Experience Center', 'service', 40.13, 55.45],
  ['xl', '犀牛馆', 'Rhinos', 'land', 25.0, 66.5],
  ['yl', '野驴', 'Wild Donkeys', 'land', 30.94, 62.18],
  ['hm', '河马馆', 'Hippos', 'land', 34.1, 63.6],
  ['yt', '羊驼', 'Alpacas', 'land', 29.5, 76.55],
  ['ds', '袋鼠', 'Kangaroos', 'land', 32.5, 76.55],
  ['bm', '斑马', 'Zebras', 'land', 37.19, 62.36],
  ['dx', '象馆', 'Elephants', 'land', 30.6, 74.4],
  ['cjl', '长颈鹿馆', 'Giraffes', 'land', 35.94, 76.55],
  ['klg', '恐龙谷', 'Dinosaur Valley', 'service', 55.0, 84.36],
  ['lingyang', '羚羊馆', 'Antelopes', 'land', 61.0, 76.55],
  ['xmg', '熊猫馆', 'Pandas', 'land', 66.13, 63.09, 'panda'],
  ['xmyc', '熊猫运动场', 'Panda Playground', 'land', 65.5, 77.9, 'panda'],
  ['kpjs', '科普教室', 'Education Center', 'service', 65.0, 83.64],
  ['xxm', '小熊猫', 'Red Pandas', 'land', 69.0, 63.64],
  ['dem', '东二门', 'East Gate 2', 'service', 87.19, 78.91],
  ['etkplyb', '儿童科普乐园B', "Children's Park B", 'service', 78.88, 43.09],
  ['lyl', '鸟语林', "Bird's Woods", 'bird', 41.13, 30.73, 'bird'],
  ['etkplya', '儿童科普乐园A', "Children's Park A", 'service', 80.13, 39.09],
  ['dym', '东一门', 'East Gate 1', 'service', 89.38, 33.82],
  ['bgqy', '办公区域', 'Office Building', 'service', 78.13, 35.64],
  ['yq', '游禽', 'Swimming Birds', 'bird', 46.56, 24.73, 'bird'],
  ['thx', '桃花溪', 'Peach Blossom Brook', 'service', 88.75, 48.64],
  ['jyg', '金鱼馆', 'Goldfish House', 'water', 49.13, 70.73, 'fish'],
  ['lake', '水景湖', 'Waterbird Lake', 'water', 53.25, 71.8, 'fish'],
  ['lxpxdwg', '两栖爬行动物馆', 'Amphibians & Reptiles', 'amphibian', 50.38, 54.73, 'frog'],
  ['httd', '鹤汀湿地', 'Misty Crane Wetland', 'bird', 56.6, 38.2, 'bird'],
  ['sq', '涉禽', 'Wading Birds', 'bird', 44.13, 34.91, 'bird'],
  ['ywy', '鹦鹉苑', 'Parrot Garden', 'bird', 41.0, 33.82, 'bird'],
  ['pq', '攀禽', 'Climbing Birds', 'bird', 58.13, 23.82, 'bird'],
  ['mq', '猛禽', 'Raptorial Birds', 'bird', 55.25, 23.45, 'bird'],
  ['zkl', '雉科笼', 'Pheasants', 'bird', 52.38, 39.64, 'bird'],
  ['qe', '企鹅馆', 'Penguins', 'bird', 52.38, 23.45, 'bird'],
  ['ssly', '水上乐园', 'Water Park', 'service', 44.38, 44.55],
  ['sqh', '水禽湖', 'Waterfowl Lake', 'bird', 46.0, 38.55, 'bird'],
  ['hl', '狐狸', 'Foxes', 'land', 34.0, 45.27],
  ['yb', '云豹', 'Clouded Leopard', 'land', 33.0, 48.91],
  ['mlx', '马来熊', 'Sun Bears', 'land', 30.25, 52.0],
  ['jm', '金猫', 'Golden Cats', 'land', 27.25, 52.73],
  ['syy', '兽医院', 'Veterinary Hospital', 'service', 75.31, 21.36],
  ['zq', '走禽', 'Cursorial Birds', 'bird', 49.5, 23.82, 'bird']
];

const HOTSPOTS = RAW_HOTSPOTS.map(function (row) {
  const id = row[0];
  const name = row[1];
  const en = row[2];
  const cat = row[3];
  const x = row[4];
  const y = row[5];
  const anim = row[6] || CATEGORIES[cat].anim;
  const custom = CUSTOM[id] || {};
  return {
    id: id,
    name: name,
    en: en,
    cat: cat,
    x: x,
    y: y,
    anim: anim,
    tag: custom.tag || CATEGORIES[cat].label,
    desc: custom.desc || (name + "位于重庆动物园导览图的" + CATEGORIES[cat].label + "板块。这里可以结合园区道路与周边场馆，观察动物行为、理解栖息环境，并与其他点位串联成完整游览路线。"),
    highlights: custom.highlights || CATEGORIES[cat].highlights,
    history: custom.history || ''
  };
});

const TIMELINE = [
  { year: '1953', title: '筹建公园', text: '重庆市决定筹建大型公园，以杨家坪下石桥桃花溪为中心开始规划。' },
  { year: '1955', title: '西区公园开放', text: '1月正式对外开放，最初展出动物11种60只，成为重庆人的集体记忆起点。' },
  { year: '1958', title: '确定为动物园方向', text: '西区公园扩建并逐步转向动物园功能，奠定后续发展基础。' },
  { year: '1960', title: '更名重庆动物园', text: '10月正式更名为“重庆动物园”，同年开始饲养大熊猫。' },
  { year: '1962', title: '金鱼馆建成', text: '金鱼馆竣工，开创动物展示功能、游览观赏与园林绿化融合的先例。' },
  { year: '1989', title: '熊猫馆重建', text: '在1960年熊猫洞基础上重新设计修建，形成生态型熊猫馆。' },
  { year: '2002', title: '鸟语林始建', text: '生态型开放式鸟类展区开始建设，后于2019年升级改造重新开放。' },
  { year: '至今', title: '综合服务平台', text: '发展为集科普教育、动物保护、科学研究与休闲娱乐于一体的大型城市动物园。' }
];

const FEATURES = [
  { icon: 'panda', title: '大熊猫名片', text: '全国最早饲养大熊猫的城市动物园之一，也是重要的大熊猫繁育基地。' },
  { icon: 'tiger', title: '虎山与园标', text: '虎山位于园区中心，虎形象也是重庆动物园的园标，象征勇气与力量。' },
  { icon: 'garden', title: '山城园林', text: '园区依浅丘而建，桃花溪穿园流过，绿地率高，形成独特的山城动物园景观。' },
  { icon: 'fish', title: '金鱼馆经典', text: '1962年建成的金鱼馆，是园林建筑与动物展示结合的典范，2017年获评重庆公园最美景点。' }
];

const ROUTES = [
  {
    id: 'panda',
    name: '熊猫优先线',
    desc: '从东二门入园，先打卡熊猫馆，再串联小熊猫、草食动物与金鱼馆。',
    stops: ['dem', 'xmg', 'xxm', 'cjl', 'dx', 'jyg', 'lxpxdwg']
  },
  {
    id: 'family',
    name: '亲子科普线',
    desc: '适合带孩子观察动物行为、参与自然教育与互动体验。',
    stops: ['dem', 'etkplyb', 'kpjs', 'kadwq', 'hg', 'xxg', 'jyg', 'lxpxdwg']
  },
  {
    id: 'bird',
    name: '观鸟湿地线',
    desc: '从西门沿水禽湖进入鸟禽板块，再走到晨雾缭绕的鹤汀湿地。',
    stops: ['xm', 'sqh', 'yq', 'httd', 'lyl', 'ywy', 'sq', 'mq', 'dym']
  },
  {
    id: 'star',
    name: '新馆精华线',
    desc: '东二门入园，串联熊猫馆、熊猫运动场、水景湖、河马池与犀牛馆，最后到鹤汀湿地。',
    stops: ['dem', 'xmg', 'xmyc', 'lake', 'hm', 'xl', 'httd']
  }
];
