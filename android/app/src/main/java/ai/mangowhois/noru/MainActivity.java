package ai.mangowhois.noru;
import android.Manifest;
import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.webkit.*;
import android.net.Uri;
import android.speech.*;
import android.speech.tts.TextToSpeech;
import android.car.Car;
import android.car.VehiclePropertyIds;
import android.car.hardware.CarPropertyValue;
import android.car.hardware.property.CarPropertyManager;
import android.car.drivingstate.CarUxRestrictions;
import android.car.drivingstate.CarUxRestrictionsManager;
import android.util.Log;
import java.util.Locale;
import java.util.ArrayList;
import org.json.JSONObject;

public class MainActivity extends Activity {
 private WebView web;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private Car car;
 private CarPropertyManager properties;
 private CarUxRestrictionsManager restrictions;
 private SpeechRecognizer recognizer;
 private TextToSpeech tts;
 private ai.pleos.playground.tts.TextToSpeech pleosTts;
 private ai.pleos.playground.stt.SpeechToText pleosStt;
 private NoruNavigation navigation;
 private boolean pleosTtsReady=false,pleosSttReady=false,listening=false,spoken=false;
 private int speechGeneration=0;
 private boolean ttsReady=false, ready=false;
 private final Runnable poll=new Runnable(){public void run(){sendVehicle();handler.postDelayed(this,1000);}};
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);setContentView(web);web.setBackgroundColor(0xffdce7cc);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);
  WebView.setWebContentsDebuggingEnabled(true);
  web.addJavascriptInterface(new VoiceBridge(),"NoruNative");
  web.setWebChromeClient(new WebChromeClient(){@Override public boolean onConsoleMessage(ConsoleMessage m){Log.i("NoruWeb",m.message());return true;}});
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !trusted(r.getUrl());}
   @Override public void onPageFinished(WebView v,String url){ready=trusted(Uri.parse(url));sendVehicle();if(ready&&navigation!=null)navigation.requestState();}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())Log.e("NoruWeb","Page load failed "+e.getErrorCode());}
  });
  tts=new TextToSpeech(this,status->{if(status==TextToSpeech.SUCCESS){int result=tts.setLanguage(Locale.KOREAN);ttsReady=result>=0;Log.i("NoruVoice","TTS ready="+ttsReady);}else Log.w("NoruVoice","TTS initialization failed");});
  initializePleosSpeech();
  navigation=new NoruNavigation(this,handler,stateSnapshot->{if(ready&&web!=null)web.evaluateJavascript("window.dispatchEvent(new CustomEvent('noru:navigation',{detail:"+stateSnapshot.toString()+"}))",null);});
  try{car=Car.createCar(this,handler,Car.CAR_WAIT_TIMEOUT_DO_NOT_WAIT,(c,connected)->{if(connected){properties=(CarPropertyManager)c.getCarManager(Car.PROPERTY_SERVICE);restrictions=(CarUxRestrictionsManager)c.getCarManager(Car.CAR_UX_RESTRICTION_SERVICE);}else{properties=null;restrictions=null;}sendVehicle();});}catch(Exception e){Log.w("NoruCar","Vehicle signals unavailable");}
  web.loadUrl("https://noru.mangowhois.ai");handler.post(poll);
  if(checkSelfPermission("android.car.permission.CAR_SPEED")!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{"android.car.permission.CAR_SPEED"},43);
 }
 private boolean trusted(Uri u){return "https".equals(u.getScheme())&&"noru.mangowhois.ai".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
 private void sendVehicle(){
  if(!ready||web==null)return;boolean parked=false;String source="unknown";
  try{
   if(properties!=null&&restrictions!=null){CarPropertyValue<?> speed=properties.getProperty(VehiclePropertyIds.PERF_VEHICLE_SPEED,0);CarPropertyValue<?> gear=properties.getProperty(VehiclePropertyIds.GEAR_SELECTION,0);CarUxRestrictions ux=restrictions.getCurrentCarUxRestrictions();
    boolean valid=speed.getStatus()==CarPropertyValue.STATUS_AVAILABLE&&gear.getStatus()==CarPropertyValue.STATUS_AVAILABLE;
    parked=valid&&Math.abs(((Number)speed.getValue()).floatValue())<.01&&((Number)gear.getValue()).intValue()==4&&!ux.isRequiresDistractionOptimization()&&ux.getActiveRestrictions()==0;
    source=valid?"aaos":"unavailable";
   }
  }catch(Exception e){source="restricted";}
  web.evaluateJavascript("window.dispatchEvent(new CustomEvent('noru:vehicle',{detail:{parked:"+parked+",source:'"+source+"'}}))",null);
  Log.d("NoruCar","parked="+parked+" source="+source);
 }
 private void voiceError(String message){handler.post(()->{if(ready)web.evaluateJavascript("window.noruVoiceError?.("+JSONObject.quote(message)+")",null);});}
 public class VoiceBridge {
  @JavascriptInterface public void requestNavigationState(){handler.post(()->{if(ready&&navigation!=null)navigation.requestState();});}
  @JavascriptInterface public void speak(String text){handler.post(()->{if(!ready||text==null||text.length()>500)return;speakResult(text);});}
  @JavascriptInterface public void stopListening(){handler.post(()->{stopRecognition();});}
  @JavascriptInterface public void listen(){handler.post(()->{if(!ready)return;if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},42);return;}beginListening();});}
 }
 private void beginListening(){
  if(pleosSttReady){
   stopSpeech();listening=true;final int generation=++speechGeneration;
   try{pleosStt.request();Log.i("NoruVoice","pleos.stt.request mode=ON_DEVICE");handler.postDelayed(()->{if(listening&&generation==speechGeneration){stopRecognition();voiceError("목소리가 들리지 않았어요. 다시 말씀해 주세요.");}},15000);}catch(Exception e){listening=false;voiceError("음성 인식을 시작하지 못했어요. 다시 말씀해 주세요.");Log.w("NoruVoice","pleos.stt.request failed "+e.getClass().getSimpleName());}
   return;
  }
  if(!SpeechRecognizer.isRecognitionAvailable(this)){voiceError("이 에뮬레이터에 음성 인식 서비스가 없어요. 웹 브라우저의 음성 명령을 이용해 주세요.");return;}
  if(recognizer==null){recognizer=SpeechRecognizer.createSpeechRecognizer(this);recognizer.setRecognitionListener(new RecognitionListener(){
   public void onReadyForSpeech(Bundle b){}public void onBeginningOfSpeech(){}public void onRmsChanged(float f){}public void onBufferReceived(byte[] b){}public void onEndOfSpeech(){}public void onPartialResults(Bundle b){}public void onEvent(int t,Bundle b){}
   public void onError(int e){voiceError("음성을 인식하지 못했어요. 다시 말씀해 주세요.");Log.w("NoruVoice","Recognition error="+e);}
   public void onResults(Bundle b){ArrayList<String> texts=b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);if(texts!=null&&!texts.isEmpty()&&ready)web.evaluateJavascript("window.noruVoiceResult?.("+JSONObject.quote(texts.get(0))+")",null);}
  });}
  Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"ko-KR");intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);recognizer.startListening(intent);
 }

 private final ai.pleos.playground.tts.listener.EventListener pleosTtsListener=new ai.pleos.playground.tts.listener.EventListener(){
  public void onReady(){Log.i("NoruVoice","pleos.tts.ready");}
  public void onStart(){Log.i("NoruVoice","pleos.tts.started");}
  public void onDone(){handler.post(()->{spoken=false;Log.i("NoruVoice","pleos.tts.completed");});}
  public void onStop(){handler.post(()->{spoken=false;});}
  public void onError(ai.pleos.playground.tts.constant.ErrorType e){handler.post(()->{spoken=false;voiceError("음성 안내가 잠시 쉬고 있어요. 화면에서 결과를 확인해 주세요.");Log.w("NoruVoice","pleos.tts.error "+e.name());});}
  public void onUpdatedRms(double rms){}
 };
 private final ai.pleos.playground.stt.listener.ResultListener pleosSttListener=new ai.pleos.playground.stt.listener.ResultListener(){
  public void onReady(){Log.i("NoruVoice","pleos.stt.ready");}
  public void onStartedRecognition(){Log.i("NoruVoice","pleos.stt.started");}
  public void onUpdated(String text,boolean complete){if(complete&&text!=null&&!text.trim().isEmpty())handler.post(()->{listening=false;speechGeneration++;if(ready)web.evaluateJavascript("window.noruVoiceResult?.("+JSONObject.quote(text)+")",null);Log.i("NoruVoice","pleos.stt.final chars="+text.length());});}
  public void onEndedRecognition(){Log.i("NoruVoice","pleos.stt.ended");}
  public void onError(ai.pleos.playground.stt.constant.ErrorType e){handler.post(()->{listening=false;speechGeneration++;voiceError("음성을 인식하지 못했어요. 다시 말씀해 주세요.");Log.w("NoruVoice","pleos.stt.error "+e.name());});}
  public void onUpdatedEpdData(long on,long off){}public void onUpdatedRms(double rms){}
 };
 private void initializePleosSpeech(){
  try{
   pleosTts=new ai.pleos.playground.tts.TextToSpeech(getApplicationContext(),ai.pleos.playground.tts.constant.Mode.ON_DEVICE);
   pleosTts.initialize(new ai.pleos.playground.tts.listener.OnInitializeListener(){
    public void onSuccess(){handler.post(()->{try{pleosTts.addEventListener(pleosTtsListener);pleosTts.setLocale(Locale.KOREA);pleosTts.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build());pleosTtsReady=true;Log.i("NoruVoice","pleos.tts.initialized mode=ON_DEVICE");}catch(Exception e){Log.w("NoruVoice","pleos.tts.configure failed");}});}
    public void onFailure(ai.pleos.playground.tts.constant.ErrorType e){Log.w("NoruVoice","pleos.tts.initialize failed "+e.name());}
   });
   pleosStt=new ai.pleos.playground.stt.SpeechToText(getApplicationContext(),ai.pleos.playground.stt.constant.Mode.ON_DEVICE);
   pleosStt.initialize(new ai.pleos.playground.stt.listener.OnInitializeListener(){
    public void onSuccess(){handler.post(()->{try{pleosStt.addListener(pleosSttListener);pleosStt.setLocale(Locale.KOREA);pleosSttReady=true;Log.i("NoruVoice","pleos.stt.initialized mode=ON_DEVICE");}catch(Exception e){Log.w("NoruVoice","pleos.stt.configure failed");}});}
    public void onFailure(ai.pleos.playground.stt.constant.ErrorType e){Log.w("NoruVoice","pleos.stt.initialize failed "+e.name());}
   });
  }catch(Exception e){Log.w("NoruVoice","Pleos speech unavailable "+e.getClass().getSimpleName());}
 }
 private void stopSpeech(){try{if(pleosTts!=null)pleosTts.stop();}catch(Exception ignored){}if(tts!=null)tts.stop();spoken=false;}
 private void stopRecognition(){speechGeneration++;listening=false;try{if(pleosStt!=null)pleosStt.stop();}catch(Exception ignored){}if(recognizer!=null)recognizer.cancel();}
 private void speakResult(String text){
  if(pleosTtsReady){stopSpeech();spoken=true;final int generation=++speechGeneration;try{pleosTts.speak(text,true);Log.i("NoruVoice","pleos.tts.request chars="+text.length());handler.postDelayed(()->{if(spoken&&generation==speechGeneration){stopSpeech();voiceError("음성 안내를 끝내지 못했어요. 화면에서 결과를 확인해 주세요.");Log.w("NoruVoice","pleos.tts.timeout");}},12000);}catch(Exception e){spoken=false;voiceError("음성 안내를 시작하지 못했어요.");}return;}
  if(ttsReady)tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"noru-result");else voiceError("차량의 한국어 음성 출력이 준비되지 않았어요.");
 }

 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){super.onRequestPermissionsResult(request,permissions,grants);if(request==42){if(grants.length>0&&grants[0]==PackageManager.PERMISSION_GRANTED)beginListening();else voiceError("마이크 사용이 허용되지 않았어요.");}}
 @Override protected void onPause(){super.onPause();stopRecognition();stopSpeech();web.onPause();}
 @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
 @Override protected void onDestroy(){ready=false;if(navigation!=null)navigation.close();handler.removeCallbacksAndMessages(null);if(recognizer!=null)recognizer.destroy();if(tts!=null)tts.shutdown();if(pleosTts!=null){pleosTts.removeEventListener(pleosTtsListener);pleosTts.release();}if(pleosStt!=null){pleosStt.removeListener(pleosSttListener);pleosStt.release();}if(car!=null)car.disconnect();web.removeJavascriptInterface("NoruNative");web.destroy();super.onDestroy();}
}
