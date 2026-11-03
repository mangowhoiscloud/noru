import {test} from 'node:test';
import assert from 'node:assert/strict';
import {VoicePlayer,type VoiceAudio} from './voicePlayer.ts';
import {chooseRecognition} from './voiceRecognition.ts';
import {parseCommand} from './domain.ts';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function setup(){
 let now=0;const played:string[]=[],errors:string[]=[],states:boolean[]=[];
 const audio:VoiceAudio={src:'',currentTime:0,volume:1,preload:'',onended:null,onerror:null,pause(){},async play(){played.push(audio.src);}};
 const player=new VoicePlayer(audio,m=>errors.push(m),s=>states.push(s),()=>now);
 return {audio,player,played,errors,states,time:(t:number)=>{now=t;},end:()=>audio.onended?.(new Event('ended'))};
}
test('voice: a friend waits for departure, a pause interrupts both and late callbacks are ignored',async()=>{
 const t=setup();t.player.say(['depart']);await tick();const oldEnded=t.audio.onended;
 t.player.say(['friend_noru'],{ambient:true});assert.equal(t.played.length,1);
 t.player.say(['pause']);oldEnded?.(new Event('ended'));await tick();
 assert.deepEqual(t.played,['/audio/noru-v1/depart.mp3','/audio/noru-v1/pause.mp3']);
 t.end();assert.equal(t.states.at(-1),false);
});
test('voice: friend announcements drain in order without overlap, obsolete cues expire',()=>{
 const t=setup();t.player.say(['depart']);t.player.say(['friend_noru','friend_snow'],{ambient:true});
 t.end();assert.equal(t.played.at(-1),'/audio/noru-v1/friend_noru.mp3');
 t.time(9000);t.end();assert.equal(t.played.length,2);
});
test('voice: mute cancels the queue and only explicit preview can play while muted',()=>{
 const t=setup();t.player.say(['depart','friend_noru']);t.player.setEnabled(false);t.end();
 t.player.say(['pause']);assert.equal(t.played.length,1);
 t.player.say(['welcome'],{force:true});assert.equal(t.played.length,2);
});
test('voice: failed autoplay reports the recovery action without another speech engine',async()=>{
 const t=setup();t.audio.play=()=>Promise.reject(new Error('NotAllowedError'));
 t.player.say(['welcome']);await tick();assert.equal(t.errors.length,1);assert.match(t.errors[0],/목소리 듣기/);assert.equal(t.states.at(-1),false);
});
test('voice: a stale rejected play promise cannot stop a newer cue',async()=>{
 const t=setup();let reject!:(e:Error)=>void;t.audio.play=()=>new Promise((_,no)=>{reject=no;});
 t.player.say(['depart']);t.audio.play=async()=>{};t.player.say(['pause']);reject(new Error('interrupted'));await tick();
 assert.equal(t.errors.length,0);assert.equal(t.states.at(-1),true);
});
test('recognition: close competing intents and low confidence are not executed',()=>{
 assert.equal(chooseRecognition([{transcript:'출발해',confidence:.82},{transcript:'멈춰',confidence:.78}]),undefined);
 assert.equal(chooseRecognition([{transcript:'출발해',confidence:.25}]),undefined);
 assert.equal(chooseRecognition([{transcript:'마당 열어 줘',confidence:.9},{transcript:'마당을 열어',confidence:.85}]),'마당 열어 줘');
 assert.equal(chooseRecognition([{transcript:'잠깐 쉬자',confidence:0}]),'잠깐 쉬자');
});
test('commands: restful phrases and negated departure stop the demo',()=>{
 for(const phrase of ['잠깐 쉬자','이제 쉬어','출발하지 마','시작하지 마','가지 마'])assert.equal(parseCommand(phrase),'stop',phrase);
 assert.equal(parseCommand('삼청공원으로 출발해'),'start');
});
