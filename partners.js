/* 22 位在地夥伴與技能（依 網頁操作說明書 第 4.7 節） */
(function () {
  'use strict';
  const D = ST.data;
  // id, 名稱, 縣市, 圖示, 顏色, 類型, 每關次數, 技能, 登場台詞
  const P = [
    ['xiaoshuidi', '小水滴', 'taipei', '💧', '#5FA8D3', 'active', 1, '降溫：10 秒內烤台上的香腸不會烤焦', '北投溫泉的水氣，幫你把炭火降降溫！'],
    ['chenshixuan', '陳士軒', 'newtaipei', '🕶️', '#6C7A89', 'passive', 0, 'Combo 中斷時保留一半 Combo 數', '節奏斷了沒關係，撐住一半就好！'],
    ['wangfei', '王妃', 'taoyuan', '👸', '#D873A6', 'active', 1, '所有排隊客人耐心 +30%', '各位客人，再稍等一下喔～'],
    ['leicha', '擂茶擂擂', 'hsinchucounty', '🍵', '#7FA36B', 'passive', 0, '加配料不需等待，且配料成本歸零', '客家擂茶的好料，通通送你！'],
    ['xiaocao', '小草', 'hsinchucity', '🌱', '#6DBB63', 'passive', 0, '風城涼風：從噴汁到烤焦的時間 +30%', '新竹的風，吹得炭火剛剛好。'],
    ['tonghua', '桐花妹', 'miaoli', '🌸', '#E58FA5', 'passive', 0, '老熟客出現機率 +20%', '桐花開的時候，老朋友都會回來。'],
    ['lumama', '盧媽媽', 'taichung', '👩‍🍳', '#E39B5B', 'active', 2, '媽媽幫忙：手上菜色剩下的加工步驟立即完成（每關 2 次）', '來，媽媽幫你一把！'],
    ['rouyuan', '肉圓寶', 'changhua', '🥟', '#B98B62', 'passive', 0, '組合菜（切盤、便當、大腸包小腸）售價 +10%', '搭配得好，價值就更高！'],
    ['chaya', '茶芽芽', 'nantou', '🌿', '#5E9C76', 'passive', 0, '所有客人耐心 +10%', '喝口茶，大家都不急了。'],
    ['huasheng', '花生仔', 'yunlin', '🥜', '#B98A57', 'passive', 0, '食材成本 −10%', '雲林好食材，產地直送比較省！'],
    ['train', '森林小火車', 'chiayicounty', '🚂', '#B5533C', 'active', 1, '15 秒內客人進場速度 ×2', '嘟嘟——客人一車一車載來囉！'],
    ['jirou', '雞肉飯飯', 'chiayicity', '🍚', '#D9A94F', 'passive', 0, '便當加白飯不需等待，便當售價 +15%', '白飯淋上雞油，便當更值錢！'],
    ['laihuang', '賴皇', 'tainan', '🤴', '#C9962B', 'passive', 0, '完美出餐的小費係數由 2.0 提高為 2.5', '府城人最懂火候，完美就要多賞！'],
    ['whale', '港都小鯨', 'kaohsiung', '🐋', '#3E7CB1', 'active', 1, '10 秒內所有上菜都視為完美出餐', '港都大浪來，每份都完美！'],
    ['tuna', '黑鮪仔', 'pingtung', '🐟', '#2F4858', 'passive', 0, '團購禮盒售價 +15%，團購主倒數 +15 秒', '大單交給我，保證準時！'],
    ['balloon', '熱氣球球', 'taitung', '🎈', '#F28C28', 'active', 1, '本關時間 +10 秒', '飛高一點，時間就多一點！'],
    ['hualienwang', '花蓮王', 'hualien', '🏔️', '#4F8A68', 'passive', 0, 'Combo 間隔由 5 秒放寬為 7 秒', '慢慢來，花蓮的節奏剛剛好。'],
    ['qingsong', '青松哥', 'yilan', '🌲', '#3D7A4A', 'passive', 0, '烤焦不扣食材成本，焦掉的香腸自動清除', '焦了？我幫你收，別在意！'],
    ['lighthouse', '小燈塔', 'keelung', '🗼', '#E05A47', 'passive', 0, '每關第一位要生氣離開的客人，會回頭再等 10 秒', '燈塔亮著，客人就找得到回來的路。'],
    ['shuangxin', '雙心石滬', 'penghu', '💞', '#E8508A', 'passive', 0, '每第 10 位客人的收入 ×2', '好事成雙，第十位加倍！'],
    ['windlion', '風獅爺仔', 'kinmen', '🦁', '#C2873F', 'active', 1, '鎮攤：10 秒內所有客人耐心不下降', '有我鎮攤，客人都安心等！'],
    ['bluetear', '藍眼淚', 'lienchiang', '✨', '#2FC4C8', 'passive', 0, '夜市波間休息 5 → 10 秒，夜市收入 +10%', '夜裡的海會發光，夜市也會發光。'],
  ];
  D.partners = {};
  D.partnerOrder = [];
  P.forEach((p) => {
    D.partners[p[0]] = { id: p[0], name: p[1], county: p[2], icon: p[3], color: p[4], type: p[5], uses: p[6], desc: p[7], line: p[8] };
    D.partnerOrder.push(p[0]);
  });
})();
