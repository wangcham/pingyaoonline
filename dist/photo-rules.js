export const kinds=['建筑缺失','外观变化','位置或朝向','道路与街巷','绿化与设施','其他'];
export const angles=['正面','侧面','背面','远景','细节','其他'];
export const states={
  submitted:'待审核',more:'待补充',queued:'待建模',building:'建模中',
  checking:'待验收',live:'已上线',rejected:'未采纳',duplicate:'重复反馈'
};
export const moves={
  submitted:['queued','more','rejected','duplicate'],
  queued:['building','more','rejected','duplicate'],
  building:['checking','more','rejected'],
  checking:['live','building','more','rejected']
};
export const messageRequired=['more','rejected','duplicate','live'];
export const maxImages=8,perBatch=4;
