// Survey boards. Scores are a pretend survey of "100 people", written for the game.
// q: [characters, pinyin, English]
// a: answers on the board, most popular first: [characters, pinyin, English, points]
// d: decoys (not on the board). Answers + decoys = 12 tiles.
export const BOARDS = [
  { id: 'film', q: ['圣诞电影里有什么？', 'Shèngdàn diànyǐng lǐ yǒu shénme?', 'What is in a Christmas film?'],
    a: [['圣诞老人', 'Shèngdàn Lǎorén', 'Father Christmas', 38], ['驯鹿', 'xùnlù', 'reindeer', 20], ['雪', 'xuě', 'snow', 15], ['雪人', 'xuěrén', 'snowman', 12], ['小精灵', 'xiǎo jīnglíng', 'elf', 8]],
    d: [['恐龙', 'kǒnglóng', 'dinosaur'], ['老虎', 'lǎohǔ', 'tiger'], ['足球', 'zúqiú', 'football'], ['机器人', 'jīqìrén', 'robot'], ['外星人', 'wàixīngrén', 'alien'], ['鲨鱼', 'shāyú', 'shark'], ['熊猫', 'xióngmāo', 'panda']] },
  { id: 'home', q: ['圣诞节你在家里看到什么？', 'Shèngdànjié nǐ zài jiā lǐ kàndào shénme?', 'What do you see at home at Christmas?'],
    a: [['圣诞树', 'shèngdànshù', 'Christmas tree', 34], ['礼物', 'lǐwù', 'presents', 26], ['彩灯', 'cǎidēng', 'fairy lights', 16], ['圣诞卡', 'shèngdànkǎ', 'Christmas cards', 10], ['蜡烛', 'làzhú', 'candles', 7]],
    d: [['黑板', 'hēibǎn', 'blackboard'], ['自行车', 'zìxíngchē', 'bike'], ['熊猫', 'xióngmāo', 'panda'], ['沙滩', 'shātān', 'beach'], ['书包', 'shūbāo', 'school bag'], ['西瓜', 'xīguā', 'watermelon'], ['飞机', 'fēijī', 'plane']] },
  { id: 'clothes', q: ['冬天你穿什么？', 'Dōngtiān nǐ chuān shénme?', 'What do you wear in winter?'],
    a: [['外套', 'wàitào', 'coat', 30], ['帽子', 'màozi', 'hat', 22], ['手套', 'shǒutào', 'gloves', 18], ['围巾', 'wéijīn', 'scarf', 14], ['毛衣', 'máoyī', 'jumper', 10]],
    d: [['短裤', 'duǎnkù', 'shorts'], ['裙子', 'qúnzi', 'skirt'], ['T恤', 'T xù', 'T-shirt'], ['泳衣', 'yǒngyī', 'swimsuit'], ['凉鞋', 'liángxié', 'sandals'], ['太阳镜', 'tàiyángjìng', 'sunglasses'], ['校服', 'xiàofú', 'school uniform']] },
  { id: 'do', q: ['圣诞节你做什么？', 'Shèngdànjié nǐ zuò shénme?', 'What do you do at Christmas?'],
    a: [['看电视', 'kàn diànshì', 'watch TV', 28], ['吃饭', 'chī fàn', 'eat a meal', 22], ['拆礼物', 'chāi lǐwù', 'open presents', 18], ['玩游戏', 'wán yóuxì', 'play games', 12], ['睡觉', 'shuìjiào', 'sleep', 8], ['唱歌', 'chàng gē', 'sing', 5]],
    d: [['上学', 'shàng xué', 'go to school'], ['做作业', 'zuò zuòyè', 'do homework'], ['游泳', 'yóuyǒng', 'swim'], ['考试', 'kǎoshì', 'take an exam'], ['打扫', 'dǎsǎo', 'clean'], ['跑步', 'pǎobù', 'go running']] },
  { id: 'drink', q: ['圣诞节你喝什么？', 'Shèngdànjié nǐ hē shénme?', 'What do you drink at Christmas?'],
    a: [['热巧克力', 'rè qiǎokèlì', 'hot chocolate', 30], ['茶', 'chá', 'tea', 22], ['可乐', 'kělè', 'cola', 16], ['果汁', 'guǒzhī', 'juice', 12], ['咖啡', 'kāfēi', 'coffee', 8]],
    d: [['牛奶', 'niúnǎi', 'milk'], ['豆浆', 'dòujiāng', 'soya milk'], ['汤', 'tāng', 'soup'], ['酸奶', 'suānnǎi', 'yoghurt'], ['奶茶', 'nǎichá', 'bubble tea'], ['冰水', 'bīngshuǐ', 'iced water'], ['柠檬水', 'níngméngshuǐ', 'lemonade']] },
  { id: 'gift', q: ['圣诞节你想要什么礼物？', 'Shèngdànjié nǐ xiǎng yào shénme lǐwù?', 'What present do you want for Christmas?'],
    a: [['手机', 'shǒujī', 'mobile phone', 30], ['衣服', 'yīfu', 'clothes', 20], ['巧克力', 'qiǎokèlì', 'chocolate', 15], ['袜子', 'wàzi', 'socks', 12], ['书', 'shū', 'book', 10], ['钱', 'qián', 'money', 8]],
    d: [['作业', 'zuòyè', 'homework'], ['牙刷', 'yáshuā', 'toothbrush'], ['椅子', 'yǐzi', 'chair'], ['铅笔', 'qiānbǐ', 'pencil'], ['苹果', 'píngguǒ', 'apple'], ['黑板', 'hēibǎn', 'blackboard']] },
  { id: 'feel', q: ['圣诞节你觉得怎么样？', 'Shèngdànjié nǐ juéde zěnmeyàng?', 'How do you feel at Christmas?'],
    a: [['高兴', 'gāoxìng', 'happy', 34], ['累', 'lèi', 'tired', 18], ['饱', 'bǎo', 'full', 15], ['兴奋', 'xīngfèn', 'excited', 12], ['无聊', 'wúliáo', 'bored', 8]],
    d: [['生气', 'shēngqì', 'angry'], ['难过', 'nánguò', 'sad'], ['害怕', 'hàipà', 'scared'], ['紧张', 'jǐnzhāng', 'nervous'], ['饿', 'è', 'hungry'], ['担心', 'dānxīn', 'worried'], ['生病', 'shēngbìng', 'ill']] },
  { id: 'food', q: ['圣诞节你吃什么？', 'Shèngdànjié nǐ chī shénme?', 'What do you eat at Christmas?'],
    a: [['火鸡', 'huǒjī', 'turkey', 36], ['土豆', 'tǔdòu', 'potatoes', 22], ['胡萝卜', 'húluóbo', 'carrots', 14], ['蛋糕', 'dàngāo', 'cake', 12], ['香肠', 'xiāngcháng', 'sausages', 10]],
    d: [['米饭', 'mǐfàn', 'rice'], ['面条', 'miàntiáo', 'noodles'], ['饺子', 'jiǎozi', 'dumplings'], ['汉堡包', 'hànbǎobāo', 'burger'], ['比萨饼', 'bǐsàbǐng', 'pizza'], ['寿司', 'shòusī', 'sushi'], ['冰淇淋', 'bīngqílín', 'ice cream']] },
  { id: 'people', q: ['圣诞节你和谁在一起？', 'Shèngdànjié nǐ hé shéi zài yìqǐ?', 'Who are you with at Christmas?'],
    a: [['妈妈', 'māma', 'mum', 28], ['爸爸', 'bàba', 'dad', 22], ['奶奶', 'nǎinai', 'grandma', 16], ['爷爷', 'yéye', 'grandad', 12], ['哥哥', 'gēge', 'older brother', 8], ['姐姐', 'jiějie', 'older sister', 6]],
    d: [['老师', 'lǎoshī', 'teacher'], ['同学', 'tóngxué', 'classmate'], ['医生', 'yīshēng', 'doctor'], ['校长', 'xiàozhǎng', 'head teacher'], ['警察', 'jǐngchá', 'police officer'], ['司机', 'sījī', 'driver']] },
  { id: 'weather', q: ['圣诞节的天气怎么样？', 'Shèngdànjié de tiānqì zěnmeyàng?', 'What is the weather like at Christmas?'],
    a: [['冷', 'lěng', 'cold', 38], ['下雪', 'xià xuě', 'snowy', 24], ['下雨', 'xià yǔ', 'rainy', 16], ['刮风', 'guā fēng', 'windy', 10], ['阴天', 'yīntiān', 'cloudy', 6]],
    d: [['热', 'rè', 'hot'], ['晴天', 'qíngtiān', 'sunny'], ['暖和', 'nuǎnhuo', 'warm'], ['打雷', 'dǎléi', 'thunder'], ['有雾', 'yǒu wù', 'foggy'], ['凉快', 'liángkuai', 'cool'], ['干燥', 'gānzào', 'dry']] }
];

// Boards ticked by default (8 boards + speed round fills a 55-minute lesson).
export const DEFAULT_PLAN = [0, 1, 2, 3, 5, 7, 8, 9];

// Speed round: everyone plays alone. 4 answers + 4 decoys.
export const SPEED = [
  { q: ['圣诞节是什么颜色？', 'Shèngdànjié shì shénme yánsè?', 'What colour is Christmas?'],
    a: [['红色', 'hóngsè', 'red', 40], ['绿色', 'lǜsè', 'green', 30], ['白色', 'báisè', 'white', 15], ['金色', 'jīnsè', 'gold', 10]],
    d: [['紫色', 'zǐsè', 'purple'], ['黑色', 'hēisè', 'black'], ['粉红色', 'fěnhóngsè', 'pink'], ['棕色', 'zōngsè', 'brown']] },
  { q: ['圣诞节你说什么？', 'Shèngdànjié nǐ shuō shénme?', 'What do you say at Christmas?'],
    a: [['圣诞快乐', 'Shèngdàn kuàilè', 'Merry Christmas', 50], ['谢谢', 'xièxie', 'thank you', 25], ['新年快乐', 'Xīnnián kuàilè', 'Happy New Year', 12], ['好吃', 'hǎochī', 'delicious', 8]],
    d: [['生日快乐', 'shēngrì kuàilè', 'happy birthday'], ['对不起', 'duìbuqǐ', 'sorry'], ['早上好', 'zǎoshang hǎo', 'good morning'], ['上课', 'shàng kè', 'class begins']] },
  { q: ['什么东西很冷？', 'Shénme dōngxi hěn lěng?', 'Name something cold.'],
    a: [['雪', 'xuě', 'snow', 40], ['冰淇淋', 'bīngqílín', 'ice cream', 25], ['冰', 'bīng', 'ice', 20], ['雪人', 'xuěrén', 'snowman', 10]],
    d: [['火', 'huǒ', 'fire'], ['太阳', 'tàiyáng', 'sun'], ['咖啡', 'kāfēi', 'coffee'], ['汤', 'tāng', 'soup']] },
  { q: ['圣诞节你去哪儿？', 'Shèngdànjié nǐ qù nǎr?', 'Where do you go at Christmas?'],
    a: [['家', 'jiā', 'home', 35], ['奶奶家', 'nǎinai jiā', "grandma's house", 25], ['商店', 'shāngdiàn', 'the shops', 15], ['教堂', 'jiàotáng', 'church', 10]],
    d: [['学校', 'xuéxiào', 'school'], ['医院', 'yīyuàn', 'hospital'], ['海边', 'hǎibiān', 'the seaside'], ['动物园', 'dòngwùyuán', 'the zoo']] },
  { q: ['圣诞节有什么动物？', 'Shèngdànjié yǒu shénme dòngwù?', 'Name a Christmas animal.'],
    a: [['驯鹿', 'xùnlù', 'reindeer', 45], ['火鸡', 'huǒjī', 'turkey', 20], ['狗', 'gǒu', 'dog', 15], ['猫', 'māo', 'cat', 10]],
    d: [['熊猫', 'xióngmāo', 'panda'], ['老虎', 'lǎohǔ', 'tiger'], ['猴子', 'hóuzi', 'monkey'], ['鲨鱼', 'shāyú', 'shark']] }
];
