import * as T from 'three';
import {yingxunInner,yingxunOuter,yingxunPassages,yingxunBase,yingxunDeck,yingxunCourt,yingxunEastCourt,yingxunEastCourtLevel,yingxunLocal,yingxunVaultHeight,yingxunWorld} from '../yingxun-layout.js';
import {addSurveyedGateStonework} from './GongjiStonework.js';
import {addYingxunCourtEaves,addYingxunRecessRim} from './YingxunCourtEaves.js';

const faceLeft=-15,faceRight=32,faceHeight=10.5;

// Xiquinho Silva (2019-12-09), CC BY 2.0. Perspective-corrected crop of
// the two-character tablet, recorded in data/street-review-20261209/yingxun-court.json.
// This patch occupies the unused right margin, beyond the last surveyed wall face.
function paintYingxunTablet(ctx){
 const palette='f2ede3e6e1dae2dad1d7d9d8e0d4c7d7d4d1d3d3d2cfd2d2dbccbed4cdc7d0cdcbcbcccfcbcac7d4c5b5ccc4bcc6c5c9c6c4bccfbeacc6bdb4c9b7a5c1c2c2bfbebcbdbab4bfb4a9b6b4adc1ad9bbaada0b2ada9b3ab9cb8a695afa59bb19e8ca6a49ca59e93a39a90a394859793899c8c7e918b8292847888857e857f77807a72776f6865625f524f4d403d3c272426'.match(/.{6}/g).map(rgb=>'#'+rgb);
 const pixels=atob(
  'LyQiIiQiJyMiIyMoKCsqKiQpKSkoJCIrISQiIRcaFyIiIicnGhEdHSYhISEjIyksKCkmJiYmIiQoJCAmJCknKSQiJiQkJCQkKComJigmJCYpJCEgHigmKS0sLikpKSsqKCopKikrKyoqKCspJisqKi' +
  'ssKCkqKCgoKyYqKisrKiQqJiQkGyEpKS0pKigsLCwsLCsrKykpKisqKigoKSYpKCgoKioqJCoqKikrJCEoIiQoKi4kLywvLi0rLCwqKyorJikqKCorKyoqKioqKywsKygrKikmJikqKSYiHiooKiwp' +
  'LS0pKCkoKysrLCosKy0sLCwsLSssLCosLCsrKysrLCwrLCwtKyQqLiwqLC8gLywkGBsbGwobHAkaFxcTHhoXFxINCQ0WKhwgICQmJCImLCsmIScnIyQiJB0fJiIjIyIrJyYYJiokKyssHiQbISAiLB' +
  'IcGxggICAkIiIkGxsWIikoKCYqLS4XJCAqISYbGxsgGBAWGxYXGxsWICgbGR0WLyQpKSQnIiclKyklJysoKCoqKiUfJyIoIR4cHiYkLCceJiolJSUpLSsmLBgmGA4XGhcmKiIiISImGyIiHiQpLSwe' +
  'HB8sLyYpLSsoLSssLCAqLCwqKyArKyorLx4nKisrKionJiwnGiEeIiMeJyoiKSEoJyUjISseIh0tKyUfKSciISYrLR8nIighGigpKyYrJCAhJiEYLCgsLS0sFyQsKy0sLiwtKywtLi0sLCwtLCwtLS' +
  '0tLx0mKysqKywsKxwkKScpKycrKyUpLCwtLCkqLCwtJSwtLSwsKysrLCstLS0sLC4sLS0uLSwrLC8uLi4uLy8sLCotGCstJC8tLS4uLS4uLi0sLC0rJi0uLi4uLi4uLi4uLi4uLi4uLi4uLy8vLy8v' +
  'Ly8vLy8vLy8vLy8vLy8vLy8vLy8vLy8uLi8vLi4uLi4uLi4uLi4vLyUjJyctKS0sGy4jGh0dIyQlHx8jIyMiJyciJSQiJCMlJyMnJycnJyolJScnJycnJycnJSkrKyoqJycpJyonKionJysrKysrKy' +
  'slKionJScnJycnJycpKykvIiIeJyQtJSwrIi8fHyMlIyMjJSMdGSMjIyUfHyUlHx8fJSMfJSMjIyMlJSMjJyclJyMfHycZIyUZHQ0dGR8fHyMfHx8ZHyMfHx8ZEx0ZHRMZEx8fHRkZDQgtCiIXHCQt' +
  'FiwtLi8jIx4bHx0dIyMhIx0jHyMfJRMeHh8lJiImISEkHiEjIx8jISMfHx0fHx8jJR8ZHycfHx0fIx0fIyMfHyUdIyMlHSUlHyMdHx8TGR8dERErCRonLCkuFSYpLS8iIxoXJSMdKiUkIicdFx4fKh' +
  'onJiMnKSYlHyElIh0cKyskKSsrJSMTERklJSUnJR8jIx8fHRMZHR8lGSUZGhkjJSMnIyIlEx8dIx8ZDR8qIBIlKyQsGCooLC8hFhIeIhwhIx8nJScnKRolJSclJycmJhIXIx0lJycrKycjKyEjIiUE' +
  'DQQIGR0nHx0ZJxMfHxkTCAIRBAgRER0fHRMfIx0XEh8jHRwaJSMrGBsmKyQsGCsrLC8qEhYcHh4eIx8RIyMnHScnJycnKh8jKykpIyMXJCsqKCorKyUlHycdAhEZEx8fEQgZHyMfJRkRCAQZEwgAAB' +
  'ECEyMNCAAYEh0RIx4XKxouEw4pLSwtCS0tLC8oEhgWGBgWEhYOJR8dIxIWHCklJSUqIisgJCkrLCMpKSocFyMlJx8THR8ZERMNHx0ZIx8jHx8IAAgdHyMaEh0IDR0REQ4hFxETHR0fHx4sIBIZKSot' +
  'DSwoLC8gFhshEBQPFBQJCR8fIyIBAiEnJyUnKyEJFRcaGQ0OEhoiISojJyUjIx8jHyMTER0fHx8lJSMdEREEExcWFxoaGhMNEh4iIRwXDR8pHx8uJCMpHiYtGC0mKy8gFxAOFhUVCgoDBRYZHyMkIS' +
  'UlJycqBQkUFRUOEBsbCCcmHh0QCBIZHxklIx0fHQgfIyMfEScOGxMEJRsMExoVEAkEGxsjHgwbJB0fJREtIhoqLSEsFy0qKi8sDRcSGBsQEAYKBgUNHRkfHyUjJSYhCRAMFAoMCRoeGiMnGg4SHBEZ' +
  'HSMnHRkZBB4iIxMdJSUmCh4RIwkVCRIVFRAFFhUbGxUKGAQZJREsISsrKyIsGisrJi8sDRoWChcVCgwMDwUODRkjHyolJSokBQkKCwMKFQkOHAgXDhAQDhcmHycnJR8aHBoRGSUqGhcpKSAhJBsUCx' +
  'AbFRYGDxUPBQsUFg4CGR8sKicfJygsFykiIi8sExoYGBIQDAsPCwoJEhoeIx8XJyUEDAoGBgsGBwoOCRUUDBAMFiEoIRokKSYoIyMqJRweDg4hJhcSExIMDBUbFRYBChUPGwwPARUiHR8sKSIjJSot' +
  'FiYmKy8sFxsYGBgWIA8LFA8MCQUiIiIjJiEFBQEFBwMHDxsPCwsMFAwQGA4YGyQiISAYFhIWEgwMEhYbEg4OEREQDBYLFRUKDBUVHRcUFCQZHxMrKSYZJSctGysYLS8uFxsbFRQQFhQLBwsLBgYiIy' +
  'MXHwkCBgMQCgMGBgkLFQMPBQsLDxYWFAwYFRgbFhYWDggIBBcYEg4PFQ4bAxAPFRUMFhUYHyUbGxocFxcsJBoaKiYsFycrLS8tHCUfIhskKRYKBgcGFQkWDBgeBQYGFgcHCgcHDw8GLhYGBwsMFBUQ' +
  'FQwUFSIgGyAeFxwOBAkEEBYUFBAVEhEaGBYKFhYPGh0iFR4cHg0rJBomKiIsIC0pLy8uJSMhKRgWGCAWBgcWFhYMECEiDAcGBBUFBQYHCwEsLh4BBwsPFSAbGwwPDxUWEBwXISYkKi0sCRQPDw8VEA' +
  'gNDhIDAxYbIRobICIjHR0sJCUiKSQuICkYKC4uFx4kJBsVEAwMDAsPBQkIEhsOBgMKCS0TBgoHAwArLRMBAwMWGBQVGA8UFAwMDBscLC8vLy4jGgYPFA8UFRsYGBgGBxYYIRgYEikdHx8rKSssKy4v' +
  'HigqKy8uFRwFIBUVFgwLCwsGDAIRDQkKBgoBGy0RAQUDAwAuLREBBRUDDxUPDw8UDwwLCwICIC8jEw0REQUbIA8QFBQVFA8UAQwbGBsYFiIfHhwrLBkaJi4vHiorKi8vJBgVFA8UFBUUCxUHCgwTEx' +
  'AGAwMBFSwJAAEDARUvKh8fIgkUFAsPCwsGAgwLDxQEAC4cExMICAoKIhYPDw8VFBQUFAoHFiAQGyAkGRoqKxwTKy8vGCQmKS8vIgkUFQsPFRgVHgYDCg0JCQoGBgEAKC0aBAUGAS0sFxMXDgELDxQV' +
  'DwcMAQEKCwsBEiITFwkIDAYPCxUWCw8UDw8PGBUeFyILIBAbHR8mLBolLCovGyoqJC8vIQkUFBAFBRYKCgwLBwkJCQYGAwUtLSMfAgIHAykOCQkMBgMPDwsLDwcHCgMHCw8BAA0ZHAwQDwsKDxQVDx' +
  'QLFBQPFRUVHBAMAgoMEiUjLRwqLSgvIigqKS8vKA4MDBYKAwcPDwcHDwUFCgYGBwIKCR4TAQAAKhgFChAKCgcLCwMLDw8DAAYYBg8CAAgTDhALCwsMCwsLDxQUFQ8LFBQUIBQJBA4UDicrLRcmLCov' +
  'ISoqKy8vKBIQFRUPBw8YAwMLCgwCBQMDBQQVBRgSABUtLysWBgYHBgcPCwYDBgYYKy8tEgMQAQUIBQMGCwwFCwMPCwsVCwsLDwsLCwsMDR0WCSIqKhoiKyYvICQpKy8vKg4FDgwMBhUVEAwLCgYJAw' +
  'MGAwIMCgMGKy8sGggIAgsDAQMHBwYGAwAuLy4jEQILDwEULioLAwcBAywqAAsUCgYPDxQUGwwKHSIOHCUnKxskKiIvICYrKC8vKRIMEh4DDA8UCgULCgYGBgYFAwcDAwICHAkEBAkCAgYLKCIKDwcL' +
  'AwAuKxENDQQABiwvLyQXASArLy8sBQMMDAwLFRQWGwUXIx0QFiEmKxwpKiMvISQoKy8vJhYVCRgBAw8LDwsLBwMGBgsDAwUKAQEBCishEissLC0tKyAQAwYDCwcUIhoTBA4rLy8tJBMEHiwsLCkTHQ' +
  'EGDxQUDw8UGBAZJR8YEiImKxMmKSEvIiQkJC8vKBYMFhAUAwcPDAcHCwcDBgYBAAMgKiwrKiQhEhINDQ0RHAkWBgcPCwcDGAUOCSAtKCYXFxEBGy0aHyUTEwEGDwcUAwwLDBYRHREZHSMkKh8pKSIv' +
  'ISkkKS8vKBYHEgkMDw8SEAwJCwoHBwMhLS0hDgICABUoABwmIBAYFRUKBgsLCw8LBwwDCwMiHhwXDgUBJiYCHC0TAgUMCwwMEBQPHBIRGRMTHRoqJxMcKSUvIRskIS8vJBgMDAoUDxUbDgoGBgcLAy' +
  'ssEgQFASsAKy4pDBYaKg4KDAoMDwsPBwcLAwsGBgMBICECBgYAKxgBCi8RAgYVDw8PFRQYIR4SHxMRGR4kKh0nKSMsJiQaJi8vFgwVDA4PCQ4OCgoLBgYKAwYJCA4GFCwkHiEYAAEKLRMECxQHCwsL' +
  'CwMDCy4oAwMDIBsBAQMtKwAAFi8EAgoMDwsUFAwQGBgSGRkNGSceLBkjJicsISYcKy4vGwwQCgsUChALEAoLCwwKDAoQDgcDKy0BASQoAyQsLhEABQ8HBwcHBwEbLy8kGAEDIBsAGy8qGwADLS4IAg' +
  'cPDw8UFRgbEhgWGRMNGSshLBMcJiciJCIhJy4vGAwOBQ8HBxgYFhQPBgYKCgoKBQMDKyoEIS0kAQUtFxEEBg8VDwsDAywvLSQREwMBJCApLyYCKQUoLysBAg8HDwwUFRYYFxYQGRMfIyonLBcaKSEp' +
  'GCgdHi8uFgkOBAQCDhYHGAwPCgUDAwMDBgYDGC0NBCEgACwuEwEKBgcHDwsLARgoExoZBAMBLS0WAAAELQMJKgQCBQMLBw8WFQ8bEhUQGRkTJSclKyESLCQrGiIbGy8uFgkEEgQDAwoKCwsDBgYICQ' +
  'cHBgsGCyoZJS4gDyseCAEKCgcHBwsHBwMUDSsXAAABLi0SAA0MLQIFGAwOAw8HBwYUFRUWFBsUGRkNHxMjKxweIiEtFiQbKy8vJhIIFw4GAwUJDgwDAggNDgcLBwMHAxQbAiISACQTAQYHBwsLBw8L' +
  'BwcHASwhAAEBCyYEARcDLQIKAQAVCw8LAwYLCwsUDA8VGRkTGRkjLBoaISItGCQSLC0vGw4NExAHBxASDgMDBQQICAoGDAcDBwEoIC4UGCsEBAcLCwsHBwcDAwcHASAmAAgCAwoOBBADLQEGAAABDB' +
  'ULBwoKCxQVDyAUGhkTEyMfKxcaHiciCR4SKy8vFBYEEyEODwsbFQcGAggTCAUHBwMDAxQkACAUAAEJGAMDBgYLDwsLBwYHAwEsEhoAAQEHFAkDLQAYCgAAAAEPBwwMAxUYGxUUDRkZIxMfKxoiIiUh' +
  'DSYXKC8vGxYIGRMIAwMQBwMEBA0TEQoGBgsDCg8mLC4YFiwtIxIDBQMDBwcHAwMBICwuFwIAAAAAAwoDKgAQDwAABAkPBgsPAwUOFxcMEhETIx8jKxwmIikmHC8tLy8vHhMdEx0EBwYGCwcKCQ0TDQ' +
  'AFBgEFFCodGhIJDgUSEw4AAQMLAwMDBgYgLywoJhsQKyspJiAWEAwGFBYPGBYVDBUMBgUKFhULDhMZHSojKR4iJikkDR8eJi8uGhcNGRkJDw8PDwMMBBoRExgDBQUAFCwCASYUAQAYCAokIAUPCwsD' +
  'BgMPLhwgIiorIxcmJiwsLC0tLCwhFxwFAQwKEAwVGBAPEh0TIyomISIkJiQgFyYsKy8uCRoRDRMABxYQFAsFBBkdGhIBAgErLgEIGi4gKywbHiQtGxADBgcFAQICIAUIDRISEx4ACSEmAQQAAAAAAQ' +
  'kKDAoMEAUPGBsVEh0lIyQqJR0dIS0SFygqLS8vEhwTGRkBCxsWFAcFCBMaHBkEAxYuAgkSCiIgEQQMDCwqABsBBgMDAwYCAQkICAQJEgQXEggMAAACAgQCDgkFBwsMDxQVFhgVECMlIyYpKiMIIigc' +
  'GSoqLi8vGBEfHxcLCwoMDwcKBBMXGQgBBxspBAkBCgoVCQwUDxUbCQkBBgYPAwoLCQICAgQBAhEICRsWFg0TBAEJAgkMBw8UFBUPDxUPDx8iJCojKyQSIx8iDSYmLS8rBg4OGhIHEBsPCgoQCBMSHR' +
  'cEDAMOCQkFEA8PEAwLCwsMDAwMAwYHFRUUAgQIBAgEAggIAgELFBITEw0MCQoDCgUFChUMFhgMFhMjJiclKh0NHyMaFiQnLC8mDBIMEg4JEhgPEAYOExMZExMECQwKCgkUCwcPDwYLBwcGBwcLBgMG' +
  'BxQLCQ0IDQIIEQQECAkODRMZExMTEwEAAAEJCgoQGBYFFiEjJCclJyINER0ZECklLC8tCRcVDhEKEBgYFQoEExETExoOEgEGDAwKCw8MCw8LCwcDFQsLBwMDAwcHAQ0IER0dEx0eHA0NDQQTExMTCA' +
  '0ECAEBDAYVEBgUDxcjHCkjJiERER8TFiInLS8uCREICA0DDBQGDwsCDR0dJwIAJRogGwMDAwoFDxQHCwoAAwcLCw8GBwcHBRcTEw0cExMTGhsWHg4YGh0eHx0ZGggOBQoPFAwUAx4THyEcLBsNHSQX' +
  'GycnLS8vEhsOEQgFDxUVDAkCAh8iJAIABBkCDhQFCgoFFAsLAwYDCgcLDwwLAQAACQABDRcNDQ0SFxcXFx4XFxoaExoRCAQEBAoLFRgGChEZISMlKyANHSQXFiceLS8tEhgODQQMBxUUFgENEyMkJB' +
  'shJQASBBEQBwYGAwcDBgMFBwcGBQEBCAICBA0iHBoXFxIaGhcXGhocHBcaEw0ICAgEExUPFhYBDBMZIR8jKhwRGigXDiceLS8uGCAOHQ4PFRYSFgMEGR8nIyQpJysrCAAECRAOAgEDAwMHBgUBAgIA' +
  'AAEaExkaIxohEhcXFx4jIRscHB4XGiIaFwQEHAwQFhsVBx4TGg0nJxwRFyIeDSUdLS8uFhgSFxYPFRUVFAIRGRMlKSgnJSUoISMNExENFwkIBQMKCBENCAgRGQ0IExkaKx8cFxoaGiEhIB4cGhoaHB' +
  'oXEQQEGgUMDAwVDxIZIx4XKR4dHygcEh8iLC8uFhUSCAkVFA8KDAklHyUfHSYlIyIkHyEkJCcjEQgEGQIIARkEAQkIBAgNERMXKSMfHh0aHiEiJCMaDRceGhccDREACQ4FDAsLBwIXJB4CKx0dHCkf' +
  'DSUjKy8uFxQKGQIBDw8UBg0ZHh8TGSojJyUjIh8fIh8jHxoXGgQTDRceEg4RCAQNEhMaKSEaHBwaHiEjIRwhHh4eHRoSDgQADRkeCg8MARYkJCoiKAgEESYeEyMhLi8uHBYAEQ0CEBUYAggZJx0ZHS' +
  'klJSUnJRoZGh8jIiEhExMRESckFhMaEhENFxcdIR4hGhcaISIhJh4SEhIcIxoTEiYbIxkNCQQEAB0aISYmKg4IEyYhDR8hLi8uFhcZHSUaAhAOCRoeIh0TKSQmJycmIx8jISMkHRwgHBEfHh0kHhsR' +
  'DRMNDRkcIhoNBA4OEg4hFxwNAhETEhIaHiwlHg0NDQQAFxocHiQoJBcXEyYbBCIhLi8vGw0TFgQCBBgLFCASIR0jKCsqJyYkIR0eISEeExoeHwgTEw0IDgwICSkaCBEXHhwNCA0NDRceExoSEhMRFx' +
  'wiKRkZHAgCCQANDQkbISgqJBMNESkhCB8jLi8vJB0iFhIaFwUMDAkXHyQlKiorKComIh4kJiYpIyMjJSEjIyMkJh4iKCAhIiMdERENDRETEhocHQ0OGhEjKSQNGSMaFQ4JAQkNCCEbJiEbJBETDRkT' +
  'CB8pLi8vJCEiISQhISIgIBsgISgmICAnKyYqKSoqKSgoJiQlJCQkIiAhISIbFxoaExETERMTERETEhcWFxcXGhcZCBoXERETEhcREhYTEg4SGBgiJhMTER8RDSYoLyoOFxsYHB4XGhccFxocFxgWFh' +
  'wcFRcXFxsaGBsbHhcaFxIXFx4bFhcSFgkSDQgNDQ0NEhINEg0NEhERERESDhoWEg0NCBENEQgSDxcNEhYSEhETEiMiHysuGwcoICEiICAiISAgIiQgIiIiJiYtIRwhISQhIiAiHiEdJx4nIyIkIRsc' +
  'Gh4bGxseIhMTHhwTGhoTEhEREwgCDxAeERMZFxINExcXIBIaFhgWFSAeICEWKychGCAiGxosLCkpKCobIikmFSUmJiovGiIkJCEiISEhIR8fIh4jISIeHCQgISsgEhIbGxoXGhMZHRkZExMNER4bGx' +
  'sWIh0XGyYhJiAiGBccIiAREhwTGiEsKyYvLy0qKSotKCkqKSgqKiooKisqKCsuJigoKiokJCQmJSUjJSUlJSUjJSYkLisbKygeGh8hJiImJhgSFyUtLBgbHhcqJx4RDRccIR4TERERGhEXHBMXGhgu');
 for(let y=0;y<70;y++)for(let x=0;x<90;){
  const index=y*90+x,color=pixels.charCodeAt(index);let end=x+1;
  while(end<90&&pixels.charCodeAt(y*90+end)===color)end++;
  ctx.fillStyle=palette[color];ctx.fillRect(1956+x,12+y,end-x,1);x=end;
 }
}

// Both photographed frontages occupy full-resolution 2048x1024 halves of
// one material. The old west gate pixels retain their original resolution.
export function composeGateFacings(material){
 const cv=document.createElement('canvas');cv.width=2048;cv.height=2048;
 const g=cv.getContext('2d'),w=cv.width,h=cv.height/2;
 g.drawImage(material.map.image,0,h);
 const x=u=>(u-faceLeft)*w/(faceRight-faceLeft),y=v=>h-v*h/faceHeight;
 const sx=w/(faceRight-faceLeft),sy=h/faceHeight,p=yingxunOuter;
 let seed=291357;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 g.fillStyle='#a09c92';g.fillRect(0,0,w,h);
 const bw=.41,bh=.106;
 // Estimated on the 2025 frontal photograph, using the two niche jambs
 // as anchors. Each knot stores the bottom, top and strength of spalling.
 const worn=[[-14,4.42,7.16,0],[-13.05,4.35,7.17,.09],[-12.64,4.26,7.18,.82],
  [-10.7,4.21,7.15,.91],[-8.9,4.30,7.12,.87],[-6.8,4.26,7.10,.86],
  [-4.5,4.06,7.10,.86],[-2.31,3.79,7.12,.88],[-2.28,4.86,6.83,.30],
  [2.27,4.80,6.82,.32],[2.31,3.32,7.20,.78],[3.58,3.71,7.19,.70],
  [4.85,4.00,7.18,.63],[5.53,4.28,7.10,.47],[6.28,4.51,6.97,.17],[7.12,4.56,6.93,0]];
 const clamp=t=>Math.max(0,Math.min(1,t));
 const grain=Array.from({length:25},()=>Array.from({length:31},()=>random()-.5));
 function variation(u,v){
  const a=clamp((u-faceLeft)/(faceRight-faceLeft))*29,b=clamp(v/faceHeight)*23;
  const i=Math.floor(a),j=Math.floor(b),t=a-i,s=b-j;
  return (grain[j][i]*(1-t)+grain[j][i+1]*t)*(1-s)+(grain[j+1][i]*(1-t)+grain[j+1][i+1]*t)*s;
 }
 for(let row=0;row<100;row++)for(let col=-1;col<117;col++){
  const u=faceLeft+bw*(col+(row%2)*.5),v=row*bh;
  const sample=u+bw*.5,index=worn.findIndex(k=>k[0]>=sample),mottle=variation(sample,v);
  let wear=0;
  if(index>0){
   const a=worn[index-1],b=worn[index],t=(sample-a[0])/(b[0]-a[0]);
   const lerp=k=>a[k]+(b[k]-a[k])*t;
   wear=lerp(3)*clamp((lerp(2)-v+.1+mottle*.16)/.30)*clamp((v-lerp(1)+.60+mottle*.43)/1.02);
  }
  const salt=clamp(1-v/3.1),tone=Math.round(169+16*random()+mottle*(22+salt*13)-wear*(19+random()*24));
  const margin=.010+wear*.009,brickWidth=bw-margin-random()*.010;
  g.fillStyle='rgb('+(tone+4)+','+(tone+2)+','+(tone-6)+')';
  g.fillRect(x(u+margin),y(v+bh-.006),brickWidth*sx,(bh-.014)*sy);
  const chip=.12+.62*wear+salt*.13;
  if(random()<chip){
   const left=u+.015+random()*.10,span=brickWidth*(.18+.53*random());
   g.fillStyle='rgba(77,72,65,'+(.13+.26*wear)+')';g.fillRect(x(left),y(v+.029+random()*.018),sx*span,1+wear*1.5);
   g.fillStyle='rgba(211,205,193,'+(.28+.23*wear)+')';g.fillRect(x(left+.025),y(v+.045),sx*span*.78,.9);
  }
 }
 g.save();g.translate(x(0),y(p.spring));g.scale(sx,-sy);
 for(let row=0;row<4;row++){
  const r=p.opening+row*.175,n=26+row*2;
  for(let i=0;i<n;i++){
   const a=Math.PI*(i+.044)/n,b=Math.PI*(i+.951)/n,shade=Math.round(122+random()*42);
   g.fillStyle='rgb('+(shade+7)+','+(shade+4)+','+(shade-3)+')';
   g.beginPath();g.arc(0,0,r,a,b);g.arc(0,0,r+.163,b,a,true);g.closePath();g.fill();
  }
 }
 g.restore();
 for(let i=0;i<3300;i++){
  const u=faceLeft+random()*(faceRight-faceLeft),v=random()*faceHeight;
  g.fillStyle=i%2?'rgba(83,74,61,.10)':'rgba(232,226,216,.14)';
  g.fillRect(x(u),y(v),1+random()*4,1+random()*2);
 }
 paintYingxunTablet(g);
 material.map.dispose();
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 material.map=map;return material;
}

function yingxunParapet(a,{hole,index,from,to,normal}){
 // Leave both joins with the existing city wall open at walking height.
 if(!hole&&(index===7||index===13))return;
 const dx=to[0]-from[0],dz=to[1]-from[1],span=Math.hypot(dx,dz);
 const yaw=-Math.atan2(dz,dx),ux=dx/span,uz=dz/span;
 function block(mat,t,inset,y,width,h,depth){
  a.box(mat,from[0]+ux*t-normal[0]*inset,y,from[1]+uz*t-normal[2]*inset,width,h,depth,yaw);
 }
 if(hole||index>7){
  block('stone',span/2,.18,10.54,span,.10,.43);
  const mid=yingxunLocal(yingxunInner,(from[0]+to[0])/2,(from[1]+to[1])/2);
  if(Math.abs(mid[0])<10&&Math.abs(mid[1])<8.1)return;
  const n=Math.max(1,Math.round(span/1.95));
  for(let i=0;i<n;i++)block('wood',(i+.5)*span/n,.24,11.02,.12,1,.12);
  for(const y of [10.88,11.45])block('wood',span/2,.24,y,span,.085,.085);
  return;
 }
 block('gongjiBrick',span/2,.26,10.83,span,.66,.62);
 const n=Math.max(1,Math.round(span/2.87)),pitch=span/n,w=pitch*.80;
 for(let i=0;i<n;i++){
  const mid=(i+.5)*pitch,gap=.152,side=(w-gap)/2;
  for(const sign of [-1,1])block('gongjiBrick',mid+sign*(gap+side)/2,.27,11.54,side,.82,.59);
  block('gongjiBrick',mid,.27,11.25,gap,.24,.59);
  block('gongjiBrick',mid,.27,11.74,gap,.42,.59);
  block('stone',mid,.27,12.00,w+.10,.11,.74);
 }
}

function yingxunSouthFace(a){
 const p=yingxunOuter,verts=[],uv=[];
 const ends=[yingxunBase[3],yingxunBase[4],yingxunBase[5]].map(q=>yingxunLocal(p,...q));
 const front=u=>{const [a,b]=u<=ends[1][0]?ends:ends.slice(1);return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);};
 function point(u,y,offset){const [x,z]=yingxunWorld(p,u,front(u)+offset);return [x,y,z];}
 function quad(points){
  for(const index of [0,1,2,0,2,3]){
   const [u,y,offset]=points[index];verts.push(...point(u,y,offset));
   uv.push((u-faceLeft)/(faceRight-faceLeft),.5+.5*Math.min(.999,Math.max(.001,y/faceHeight)));
  }
 }
 const jamb=2.33,lintel=7.38;
 const knots=[ends[0][0],-jamb,jamb,ends[2][0],ends[1][0],-p.opening,p.opening];
 for(let j=1;j<48;j++)knots.push(p.opening*Math.cos(Math.PI*j/48));
 const xs=[...new Set(knots)].sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++){
  const left=xs[i-1],right=xs[i],mid=(left+right)/2;
  const floor=u=>Math.abs(mid)<p.opening?yingxunVaultHeight(p,u):-.12;
  const near=Math.abs(mid)<jamb?.017:.245;
  quad([[left,floor(left),near],[right,floor(right),near],[right,lintel,near],[left,lintel,near]]);
  quad([[left,lintel,.245],[right,lintel,.245],[right,10.5,.245],[left,10.5,.245]]);
  quad([[left,10.5,0],[right,10.5,0],[right,10.5,.245],[left,10.5,.245]]);
  if(near<.1){
   const profiles=[[lintel-.21,.017],[lintel-.21,.066],[lintel-.16,.066],[lintel-.16,.107],[lintel-.105,.107],[lintel-.105,.164],[lintel-.05,.164],[lintel-.05,.208],[lintel,.208],[lintel,.245]];
   for(let j=1;j<profiles.length;j++){
    const [ya,da]=profiles[j-1],[yb,db]=profiles[j];
    quad([[left,ya,da],[right,ya,da],[right,yb,db],[left,yb,db]]);
   }
  }
 }
 for(const sign of [-1,1]){
  const u=sign*jamb,q=[[u,-.1,.017],[u,-.1,.245],[u,lintel,.245],[u,lintel,.017]];
  quad(sign>0?q:q.reverse());
 }
 // The stone slab stands slightly proud of the recessed wall. Only this face
 // samples the original inscription, keeping the photograph's fine carving.
 const tablet=[[-.60,6.00,1956.5,81.5],[.60,6.00,2045.5,81.5],[.60,6.91,2045.5,12.5],[-.60,6.91,1956.5,12.5]];
 for(const i of [0,1,2,0,2,3]){
  const [u,y,px,py]=tablet[i];
  verts.push(...point(u,y,.043));uv.push(px/2048,1-py/2048);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 a.add(g,'fengyiWall',[0,0,0],[1,1,1],0,false,true);g.dispose();
}

export function addYingxunStonework(a){
 addSurveyedGateStonework(a,{inner:yingxunInner,passages:yingxunPassages,
  baseRing:yingxunBase,deckRing:yingxunDeck,courtyard:yingxunCourt,
  recesses:[{ring:yingxunEastCourt,level:yingxunEastCourtLevel}],
  toLocal:yingxunLocal,vaultHeight:yingxunVaultHeight,appendEdge:(arch,edge)=>{
   if(edge.recess)addYingxunRecessRim(arch,edge);
   else if(!edge.hole||edge.index!==3)yingxunParapet(arch,edge);
  }});
 addYingxunCourtEaves(a);
 yingxunSouthFace(a);
}
