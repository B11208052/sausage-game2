/* 劇情、新手引導、市場經營故事（依 task.md 附錄 C）、製作人員名單（附錄 D） */
(function () {
  'use strict';
  const D = ST.data;

  D.storyOpening = [
    { who: 'agong', expr: 'happy', text: '阿呈、阿華，你們當完兵回來啦？頭髮剃得這麼短，精神不錯喔！' },
    { who: 'acheng', expr: 'happy', text: '阿公，我跟阿華大學畢業又退伍了，我們想接手家裡的香腸攤，一起創業！' },
    { who: 'ahua', expr: 'laugh', text: '阿公，我也會認真幫忙的！收錢、招呼客人都交給我！' },
    { who: 'agong', expr: 'normal', text: '好。葉記的噴水香腸，一斤 400 元，靠的是「百年傳承老味道、品質保證」。' },
    { who: 'agong', expr: 'proud', text: '做香腸要出名，就要知道台灣人的口味，跑遍全台各地的市場！' },
    { who: 'acheng', expr: 'proud', text: '好！我們就從北投市場出發，逆時針繞台灣一圈！' },
    { who: 'ahua', expr: 'happy', text: '推著香腸攤，出發囉！' },
  ];

  D.storyEnding = [
    { who: 'agong', expr: 'happy', text: '回來啦！聽說你們把全台灣的市場都跑遍了？' },
    { who: 'acheng', expr: 'happy', text: '阿公！我們從北投出發，一路繞了台灣一圈，又從基隆直接回來了！' },
    { who: 'ahua', expr: 'laugh', text: '每個地方的人口味都不一樣，我們全部記下來了，還交了好多在地夥伴！' },
    { who: 'agong', expr: 'proud', text: '好！知道台灣人的口味，葉記的香腸就會出名了。' },
    { who: 'acheng', expr: 'laugh', text: '阿公，我出運了！！！' },
    { who: 'agong', expr: 'laugh', text: '哈哈哈！好孫子！' },
  ];

  D.tutorial = {
    1: [
      '我是阿華！先點「冷藏櫃」，把香腸放上烤台。',
      '香腸在烤了！等它冒煙、出現「噴汁啦！」時，點一下香腸拿起來。',
      '拿到香腸了！點客人就能上菜。',
      '太棒了！接下來時間開始倒數，客人會越來越多，加油！',
    ],
    '1-2': '新菜色「香腸配蒜片」：香腸烤好拿起來，點一下蒜片再上菜。5 秒內接著上菜可以累積 Combo，小費更多！',
    '1-3': '香腸放太久會焦掉，焦掉要丟進垃圾桶。客人耐心條變紅就快生氣了，先做快沒耐心的客人！',
  };

  /* 10 個經營主題：第 n 間市場對應第 n 個主題 */
  const TOPICS = [
    {
      title: '選址',
      frames: (m, c) => [
        { who: 'vendor', text: `歡迎來到${m.name}！你們知道我的攤子為什麼擺在入口旁邊嗎？` },
        { who: 'vendor', text: '來買菜的人一定會經過這裡。人潮走的路，就是生意的起點。' },
        { who: 'vendor', text: '擺攤之前，先看客人從哪裡來、往哪裡去，比什麼都重要。' },
        { who: 'acheng', expr: 'happy', text: '原來選址，就是把攤子放在客人會經過的路上！' },
      ],
    },
    {
      title: '定價策略',
      frames: (m) => [
        { who: 'vendor', text: `在${m.name}，隔壁攤降價搶客，你們要不要跟著降？` },
        { who: 'agong', text: '我們一斤賣 400 元，是因為用料和手工都在裡面。' },
        { who: 'agong', text: '亂降價，客人只會記得便宜，不會記得好吃。' },
        { who: 'ahua', expr: 'proud', text: '守住價格，靠品質讓客人覺得值得！' },
      ],
    },
    {
      title: '顧客關係經營',
      frames: (m) => [
        { who: 'vendor', text: `那位阿姨每個禮拜三都來${m.name}，我記得她喜歡烤得焦香一點。` },
        { who: 'vendor', text: '記住熟客的習慣，一句「老樣子嗎？」就讓人覺得被照顧。' },
        { who: 'vendor', text: '留住一位老客人，比找十位新客人還划算。' },
        { who: 'acheng', expr: 'happy', text: '我也要把常客的口味記在平板上！' },
      ],
    },
    {
      title: '產品組合',
      frames: () => [
        { who: 'vendor', text: '現烤的香腸，讓路過的人馬上吃得到；生香腸真空包，讓人帶回家煮。' },
        { who: 'vendor', text: '一個攤子，同時照顧「現在想吃」和「回家要煮」的客人。' },
        { who: 'vendor', text: '不同菜色互相帶客，收入就更穩。' },
        { who: 'ahua', expr: 'happy', text: '難怪我們要同時賣現烤和真空包！' },
      ],
    },
    {
      title: '成本控管',
      frames: () => [
        { who: 'agong', text: '一條烤焦的香腸，不只少賺一份，還白白浪費了食材錢。' },
        { who: 'vendor', text: '每天備多少料，要看前幾天賣多少。備太多會壞，太少又會缺貨。' },
        { who: 'agong', text: '賺錢不只看賣多少，還要看花了多少。' },
        { who: 'acheng', expr: 'proud', text: '營收扣掉成本，才是真的賺到！' },
      ],
    },
    {
      title: '通路',
      frames: () => [
        { who: 'vendor', text: '市場攤位接的是路過的客人，團購接的是一次買很多的家庭。' },
        { who: 'vendor', text: '團購單量大，但一定要準時出貨，信用最重要。' },
        { who: 'agong', text: '不同的通路，服務方式也不一樣。' },
        { who: 'ahua', expr: 'happy', text: '門市顧現場、團購顧訂單，兩邊都要照顧好！' },
      ],
    },
    {
      title: '在地化',
      frames: (m, c) => [
        { who: 'vendor', text: `${c.name}人吃香腸，最愛配「${c.local.topping}」！` },
        { who: 'vendor', text: '同一條香腸，加上在地人熟悉的味道，就更容易被接受。' },
        { who: 'vendor', text: '學會當地口味，客人就會把你當自己人。' },
        { who: 'acheng', expr: 'laugh', text: '這就是阿公說的，要知道台灣人的口味！' },
      ],
    },
    {
      title: '品牌信任',
      frames: () => [
        { who: 'vendor', text: '做生意最怕說大話。說「全世界最好吃」，客人吃了不如預期，就不會再來。' },
        { who: 'agong', text: '我們只講做得到的：百年傳承老味道、品質保證。' },
        { who: 'agong', text: '說到做到，口碑自己會傳出去。' },
        { who: 'ahua', expr: 'proud', text: '不誇大，用每一條香腸來證明！' },
      ],
    },
    {
      title: '競爭與差異化',
      frames: (m) => [
        { who: 'vendor', text: `${m.name}這條路上有三攤在賣香腸，客人為什麼要選你？` },
        { who: 'agong', text: '我們的噴水香腸一咬就噴汁，這就是別人沒有的特色。' },
        { who: 'vendor', text: '跟別人不一樣的地方，就是客人選擇你的理由。' },
        { who: 'acheng', expr: 'proud', text: '我們的差異化，就是噴汁的那一刻！' },
      ],
    },
    {
      title: '尖峰產能',
      frames: () => [
        { who: 'vendor', text: '假日中午人一多，烤台不夠，就只能看著客人走掉。' },
        { who: 'vendor', text: '多一格烤台、一個保溫盤，尖峰時段就能多做好幾份。' },
        { who: 'agong', text: '設備和人手，要在忙起來之前準備好。' },
        { who: 'ahua', expr: 'happy', text: '升級攤位不是亂花錢，是為了接住更多客人！' },
      ],
    },
  ];

  const BEITOU = [
    { who: 'agong', text: '我們家為什麼從北投市場起家？因為這裡是附近家庭每天買菜的地方。' },
    { who: 'agong', text: '來買菜的多半是自己下廚的人，香腸買回去煎一煎，就是一道菜。' },
    { who: 'agong', text: '熟客天天見面，口味好、品質穩，他們就會一直回來。' },
    { who: 'agong', expr: 'proud', text: '選對地方，再加上熟客和老味道，攤子才能開一百年。' },
    { who: 'ahua', expr: 'happy', text: '所以葉記的起點就在這裡！我們出發吧！' },
  ];

  D.marketStory = function (c, mi) {
    const m = c.markets[mi - 1];
    const topic = TOPICS[(mi - 1) % 10];
    const frames = m.id === 'taipei-m01' ? BEITOU : topic.frames(m, c);
    const title = m.id === 'taipei-m01' ? '我們家為什麼從北投市場起家' : topic.title;
    return { title: `${m.name}學到的事：${title}`, frames };
  };
  D.topicTitle = (mi) => TOPICS[(mi - 1) % 10].title;

  /* 製作人員名單（姓名依專案 README.md） */
  D.credits = [
    { h: '香腸富翁' },
    { r: '遊戲企劃', n: '曾國華、葉蔚呈' },
    { r: '程式開發', n: '曾國華、葉蔚呈' },
    { r: '美術設計（角色、場景、UI）', n: '曾國華、葉蔚呈' },
    { r: '音樂與音效', n: '曾國華、葉蔚呈' },
    { r: '測試', n: '曾國華、葉蔚呈' },
    { r: '角色原型', n: '阿呈、阿華' },
    { r: '特別感謝', n: '北投市場葉記香腸\n全台各地市場攤商' },
    { h: '謝謝遊玩' },
  ];
})();
