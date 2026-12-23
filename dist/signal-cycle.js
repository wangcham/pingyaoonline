// Opposing directions share a phase. Three seconds amber, two all-red.
export function arterialPhase(seconds,axis){
 const t=(seconds+axis*32)%64;
 return t<27?2:t<30?1:0;
}
export const signalColors=[0xff3325,0xffbd19,0x10fb7a,0x393e3f];
