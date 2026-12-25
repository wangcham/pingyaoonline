import {isSchoolSite,schoolSiteIntersects} from './school-sites-data.js';
import {addSurveyDistrict} from './west-link-district.js';
import {isSouthLandmark} from './south-landmark-data.js';
import {createSouthCityLayout,southCitySurvey,southCityOpenGround,southCityAlleys,isSouthCityStudy,southCityRoadClear} from './south-city-survey.js';
import {addChangyuanShopRow,isChangyuanShopParcel} from './changyuan-shop-row.js';
// Separate the north and south ends of the 2.4 km corridor and divide
// its dense middle at the street. Packing the four room levels into one
// window batch leaves the same number of draws for the full district.
const southSection=(x,z)=>z<1650?0:z>=2420?3:x< -350?1:2;
export function addSouthCity(scene,shunchengLayout,{packWindows=false}={}){
 const layout=createSouthCityLayout();
 const roofs=shunchengLayout?layout.roofs.filter(p=>!shunchengLayout.intersects(p.ring)):layout.roofs;
 const district=addSurveyDistrict(scene,{name:'南城连续街坊 · 柳根街至南外环',layout:()=>({...layout,roofs}),survey:southCitySurvey,openGround:southCityOpenGround.filter(g=>!schoolSiteIntersects(g.ring)),alleys:southCityAlleys,contains:(x,z,pad)=>!shunchengLayout?.contains(x,z,pad)&&isSouthCityStudy(x,z,pad),roadClear:southCityRoadClear,reserved:(x,z,pad)=>shunchengLayout?.contains(x,z,pad)||isSchoolSite(x,z,pad)||isSouthLandmark(x,z,pad)||isChangyuanShopParcel(x,z,.2),useRaster:false,treeSpacing:44,treeSeparation:18,
  batchFineGround:true,packWindows,boxSplit:packWindows?southSection:null});
 const shops=addChangyuanShopRow(district.root),setDistrictNight=district.setNight;
 district.setNight=value=>{setDistrictNight(value);shops.setNight(value);};
 return district;
}
