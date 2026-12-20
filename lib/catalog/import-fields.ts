export const importFields = {
  entries: [
    ["id", "器材ID", "选填。已有器材更新时填写原ID；新增可留空。"],
    ["sportId", "运动代码", "必填。tt 乒乓球，badminton 羽毛球，tennis 网球，bike 自行车，skate 滑板，inline 轮滑，golf 高尔夫，run 跑步，football 足球，snow 滑雪。"],
    ["categoryId", "器材分类", "必填。使用分类参考表中的名称，例如底板、胶皮、拍框、球线。"],
    ["brand", "品牌", "必填。按品牌官方写法，例如 Butterfly。"],
    ["model", "型号", "必填。填写完整型号，例如 Viscaria。"],
    ["weight", "重量克", "选填。仅填正数；未知留空。"],
    ["specifications", "规格说明", "选填。用分号分隔，例如 Structure=纤维底板;Grip=FL/ST。更新时合并已有规格。网球可用 Head Size、String Pattern、Balance。"],
    ["sourceUrl", "资料来源网址", "必填。填写品牌或可靠资料页面的完整 HTTPS 地址。"],
    ["verificationStatus", "验证状态", "默认 Unverified；Official 为官方资料，Verified 为人工核对。"],
    ["lastUpdated", "核对日期", "必填。文本格式 YYYY-MM-DD。"],
  ],
  offers: [
    ["id", "报价ID", "选填。更新原报价时填写原ID。"],
    ["equipmentId", "器材ID", "必填。复制网站已有器材的 ID，可在器材参考表查找。"],
    ["platform", "平台", "必填。淘宝、京东或其他平台名称。"],
    ["merchantName", "商家名称", "必填。填写实际店铺名称。"],
    ["productUrl", "商品网址", "必填。该商家对应型号的完整商品链接。"],
    ["price", "价格元", "选填。填写非负数字，未知留空。"],
    ["priceType", "价格类型", "日常价、活动价、券后价或未知。"],
    ["shippingIncluded", "是否含运费", "Yes 含运费，No 不含，Unknown 未知。"],
    ["checkedAt", "检查日期", "必填。文本格式 YYYY-MM-DD。"],
    ["dataSource", "取得方式", "填写 Manual，表示人工录入。"],
    ["verificationStatus", "验证状态", "默认 Unverified；人工核对后可填 Verified。"],
  ],
} as const;
export type ImportMode = keyof typeof importFields;
export const categories: Record<string, string[]> = {
  tt: ["底板", "胶皮"], badminton: ["拍框", "球线", "手胶"], tennis: ["拍框", "球线", "配件"],
  bike: ["刹车", "后拨", "牙盘", "链条", "飞轮"], skate: ["Truck桥"], inline: ["轮滑鞋"],
  golf: ["一号木"], run: ["跑鞋"], football: ["足球鞋"], snow: ["单板"],
};

