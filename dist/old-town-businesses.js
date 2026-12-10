// Public map records reviewed 2026-12-03. Coordinates are GCJ-02, not building
// footprints. Storefront dimensions and the placement on a nearby bay are estimates.
export const oldTownBusinesses=[
 {id:'B0FFKQRO3P',name:'洪武记饭店',street:'南大街',address:'南大街84号',coordinate:[112.185963,37.203044],trade:4,kind:'restaurant',board:'#342b25',ink:'#e3bf79'},
 {id:'B0FFF9SYKT',name:'天元奎饭店',street:'南大街',address:'南大街73号',coordinate:[112.185727,37.203274],trade:4,kind:'restaurant',board:'#342c24',ink:'#e0bd73'},
 {id:'B0FFFZBGO9',name:'永隆号',street:'南大街',address:'南大街57号',coordinate:[112.185508,37.203744],trade:1,kind:'lacquer',board:'#242825',ink:'#d5b460',positionMethod:'address-interpolation',note:'店名、57号地址与门面照片已在高德核对；坐标按45号和73号之间街段估计，不是高德返回坐标。'},
 {id:'B0162017LI',name:'一得客栈',street:'沙巷街',address:'沙巷街16号',coordinate:[112.179787,37.203758],trade:6,kind:'inn',board:'#544733',ink:'#e0c693'},
 {id:'B01620NHBZ',name:'春旺客栈',street:'东郭家巷',address:'郭家巷27号',coordinate:[112.183555,37.204709],trade:6,kind:'inn',board:'#644735',ink:'#e0c693'},
 {id:'B0FFH5S24N',name:'武庙酒楼',street:'书院街',address:'书院街50号',coordinate:[112.181622,37.198167],trade:4,kind:'restaurant',board:'#252923',ink:'#dec17c',evidence:'project-poi-snapshot',facadePhoto:'https://store.is.autonavi.com/showpic/58f1b48eacab41a58fba34de3e801a75',facadeChecked:'2026-12-09'},
 {id:'B0FFIPN3D3',name:'协同庆商馆',street:'南大街',address:'南大街188号',coordinate:[112.186965,37.199919],trade:6,kind:'inn',board:'#342d27',ink:'#debc78',evidence:'project-poi-snapshot'},
 {id:'B0FFG7MDA9',name:'翔升客栈',street:'古城巷道',address:'花园街17号',coordinate:[112.184550,37.203757],trade:6,kind:'inn',board:'#53392e',ink:'#d9bb80',evidence:'project-poi-snapshot',note:'底图未命名此巷，采用点位附近巷道门面，入口估位。'},
 {id:'poi86-110536622',name:'汾酒',street:'城隍庙街',address:'城隍庙街40号',coordinate:[112.187616,37.201870],trade:3,kind:'wine',board:'#332f2b',ink:'#e0c693',source:'https://www.poi86.com/poi/amap2/110536622.html',evidence:'public-poi-archive'},
 {id:'poi86-110995960',name:'杏花村老酒坊',street:'南大街',address:'地图记录：东大街51号东南60米',coordinate:[112.185761,37.203805],trade:3,kind:'wine',board:'#614332',ink:'#e3c38a',source:'https://www.poi86.com/poi/amap2/110995960.html',evidence:'public-poi-archive',note:'原记录地址与坐标街名不同，按坐标所在南大街近似落位；当前经营状态未确认。'},
 {id:'changshengyuan-41',name:'长升源黄酒庄',street:'南大街',address:'南大街41号',trade:3,kind:'wine',source:'https://commons.wikimedia.org/wiki/File:20250606_Changshengyuan.jpg',positionMethod:'paired-ground-photographs',evidence:'2025-street-photographs',checked:'2026-12-10'},
].map(p=>({...p,source:p.source??`https://www.amap.com/place/${p.id}`,positionMethod:p.positionMethod??'map-poi',evidence:p.evidence??'public-amap-page',checked:p.checked??'2026-12-03'}));
