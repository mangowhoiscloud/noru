import {parseCommand} from './domain.ts';
export interface Alternative {transcript:string;confidence?:number;}
/** Engines disagree on confidence scales; reject only explicit weak or conflicting candidates. */
export function chooseRecognition(alternatives:Alternative[]):string|undefined {
 const first=alternatives[0];
 if(!first?.transcript.trim())return;
 if(first.confidence!==undefined&&first.confidence>0&&first.confidence<.45)return;
 const command=parseCommand(first.transcript);
 const conflict=alternatives.slice(1).some(a=>a.confidence!==undefined&&a.confidence>0&&first.confidence!==undefined&&Math.abs(first.confidence-a.confidence)<.12&&parseCommand(a.transcript)!=='unknown'&&parseCommand(a.transcript)!==command);
 return conflict?undefined:first.transcript.trim();
}
