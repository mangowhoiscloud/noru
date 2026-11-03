import {CheckCircle,DeviceMobile,WifiSlash} from '@phosphor-icons/react';
import type {PwaState} from './pwa';

export default function PwaPanel({pwa}:{pwa:PwaState}){
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 return <>
  <div className="drawer-heading"><h2>노루를 홈 화면에</h2><p>마당을 가까이 두고,<br/>연결이 없어도 친구들을 만나요.</p></div>
  <div className="install-identity"><img src="/icons/icon-192.png" alt="노루 앱 아이콘" width="64" height="64"/><div><strong>노루</strong><span>함께 떠나는 숲길</span></div></div>
  <div className={`offline-readiness ${pwa.offlineReady?'is-ready':''}`} role="status">{pwa.offlineReady?<CheckCircle size={24} weight="fill"/>:<WifiSlash size={24}/>}<div><strong>{pwa.offlineReady?'오프라인 마당 준비 완료':pwa.saving?'마당을 이 기기에 저장하고 있어요':pwa.supported?'오프라인 마당을 저장해 주세요':'이 환경에서는 오프라인 저장을 지원하지 않아요'}</strong><p>{pwa.offlineReady?'마당, 친구 모습, 수집 기록과 레벨을 볼 수 있어요.':'인터넷에 연결한 상태에서 저장을 마쳐 주세요.'}</p></div></div>
  {pwa.error&&<p className="pwa-error" role="alert">{pwa.error}</p>}
  {!pwa.offlineReady&&pwa.supported&&<button className="primary-button" disabled={pwa.saving||!pwa.online} onClick={()=>void pwa.prepareOffline()}>{pwa.saving?'마당 저장 중':'마당 다시 저장하기'}</button>}
  {pwa.installed?<p className="install-complete"><CheckCircle size={21}/>앱으로 열려 있어요.</p>:pwa.canInstall?<button className="primary-button install-action" disabled={!pwa.offlineReady} onClick={()=>void pwa.install()}><DeviceMobile size={23}/>홈 화면에 설치</button>:<div className="install-steps"><h3>{ios?'iPhone · iPad에서 추가하기':'홈 화면에 추가하기'}</h3><ol>{ios?<><li>Safari에서 노루를 열어 주세요.</li><li>공유 메뉴에서 홈 화면에 추가를 선택해 주세요.</li><li>웹 앱으로 열기가 보이면 켠 뒤 추가해 주세요.</li></>:<><li>브라우저 메뉴를 열어 주세요.</li><li>앱 설치 또는 홈 화면에 추가를 선택해 주세요.</li><li>설치 항목이 없으면 Chrome이나 Safari에서 열어 주세요.</li></>}</ol></div>}
  {pwa.updateReady&&<div className="pwa-update"><p>새 버전이 준비됐어요. 친구 기록은 유지됩니다.</p><button className="text-button" onClick={pwa.update}>새 버전 사용하기</button></div>}
  <p className="helper">처음 한 번은 인터넷에 연결해 오프라인 마당 저장을 마쳐 주세요. 지도·주행과 웹 마이크 인식은 연결이 필요해요. 저장된 음성 안내는 오프라인에서도 들을 수 있어요.</p>
  <p className="helper">친구 기록은 현재 기기와 브라우저에 저장됩니다. 브라우저 데이터를 지우면 기록과 오프라인 저장도 사라질 수 있어요. 나의 여정에서 기록 파일을 보관할 수 있습니다.</p>
 </>;
}
