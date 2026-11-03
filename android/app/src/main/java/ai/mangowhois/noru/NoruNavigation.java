package ai.mangowhois.noru;

import android.content.Context;
import android.os.Handler;
import android.util.Log;
import ai.pleos.playground.navi.constants.NaviErrorCode;
import ai.pleos.playground.navi.constants.NavigationStatus;
import ai.pleos.playground.navi.data.CurrentLocationInfo;
import ai.pleos.playground.navi.data.DestinationArrivedInfo;
import ai.pleos.playground.navi.data.DestinationInfo;
import ai.pleos.playground.navi.data.DrivingInfo;
import ai.pleos.playground.navi.data.DrivingState;
import ai.pleos.playground.navi.data.RouteStartInfo;
import ai.pleos.playground.navi.data.RouteStateInfo;
import ai.pleos.playground.navi.data.TBTInfo;
import ai.pleos.playground.navi.helper.NaviHelper;
import ai.pleos.playground.navi.helper.listener.NaviHelperEventListener;
import java.util.List;
import java.util.function.Consumer;
import kotlin.Unit;
import org.json.JSONArray;
import org.json.JSONObject;

/** Reads the vehicle's existing route. It never starts, cancels or replaces a route. */
final class NoruNavigation {
 private final Handler handler;
 private final Consumer<JSONObject> receive;
 private final JSONObject state=json("source","pleos","connected",false);
 private NaviHelper sdk;
 private boolean connected=false,closed=false;
 private long lastRequest=0;

 NoruNavigation(Context context,Handler handler,Consumer<JSONObject> receive){
  this.handler=handler;this.receive=receive;
  try{
   sdk=new NaviHelper(context.getApplicationContext());
   sdk.initialize(()->{handler.post(()->{
    if(closed)return;
    try{sdk.addListener(listener);connected=true;put(state,"connected",true);state.remove("error");publish();requestState();Log.i("NoruNavigation","connected");}
    catch(Exception e){fail("INITIALIZATION_FAILED");}
   });return Unit.INSTANCE;},error->{handler.post(()->{if(!closed)fail("INITIALIZATION_FAILED");});return Unit.INSTANCE;});
   handler.postDelayed(()->{if(!closed&&!connected)fail("CONNECTION_TIMEOUT");},10000);
  }catch(Exception e){fail("SDK_UNAVAILABLE");}
 }

 void requestState(){
  if(closed)return;
  publish();
  long now=System.currentTimeMillis();
  if(!connected||now-lastRequest<700)return;
  lastRequest=now;
  try{sdk.getRouteStateInfo();sdk.getTBTInfo();sdk.getCurrentLocationInfo();sdk.getDestinationInfo();}
  catch(Exception e){fail("READ_FAILED");}
 }

 void close(){
  closed=true;connected=false;
  if(sdk!=null){try{sdk.removeListener(listener);sdk.release();}catch(Exception ignored){}}
 }

 private static JSONObject json(Object...pairs){
  JSONObject result=new JSONObject();
  for(int i=0;i<pairs.length;i+=2)put(result,(String)pairs[i],pairs[i+1]);
  return result;
 }
 private static void put(JSONObject target,String key,Object value){try{target.put(key,value);}catch(Exception e){throw new IllegalArgumentException("Invalid navigation value",e);}}
 private static JSONObject timed(){return json("updatedAt",System.currentTimeMillis());}
 private void publish(){if(!closed){put(state,"updatedAt",System.currentTimeMillis());receive.accept(state);}}
 private void update(String key,JSONObject value){if(!closed){state.remove("error");put(state,key,value);publish();}}
 private void fail(String code){if(!closed){put(state,"error",json("updatedAt",System.currentTimeMillis(),"code",code));publish();Log.w("NoruNavigation",code);}}
 private void clearRoute(){state.remove("tbt");state.remove("driving");state.remove("destination");state.remove("location");state.remove("routeState");}
 private void routeEvent(String value){
  if(closed)return;
  clearRoute();
  update("routeEvent",json("updatedAt",System.currentTimeMillis(),"value",value));
  requestState();
 }
 private static JSONObject driving(DrivingState value){return json("name",value.getName(),"distanceM",value.getDistance(),"durationSeconds",value.getDuration());}

 private final NaviHelperEventListener listener=new NaviHelperEventListener(){
  @Override public void onTBTInfo(List<TBTInfo> values){handler.post(()->{
   JSONArray items=new JSONArray();
   for(TBTInfo value:values)if(Double.isFinite(value.getDistance()))items.put(json("type",value.getType().name(),"description",value.getDescription(),"distanceM",value.getDistance()));
   JSONObject section=timed();put(section,"items",items);update("tbt",section);Log.d("NoruNavigation","tbt count="+items.length());
  });}
  @Override public void onDrivingInfo(DrivingInfo value){handler.post(()->{
   JSONObject section=timed();put(section,"destination",driving(value.getDestination()));
   JSONArray waypoints=new JSONArray();for(DrivingState waypoint:value.getWaypoints())waypoints.put(driving(waypoint));
   put(section,"waypoints",waypoints);update("driving",section);
  });}
  @Override public void onCurrentLocationInfo(CurrentLocationInfo value){handler.post(()->{
   if(!Double.isFinite(value.getLatitude())||!Double.isFinite(value.getLongitude())||!Double.isFinite(value.getHeading()))return;
   JSONObject section=timed();put(section,"latitude",value.getLatitude());put(section,"longitude",value.getLongitude());put(section,"heading",value.getHeading());update("location",section);
  });}
  @Override public void onRouteStateInfo(RouteStateInfo value){handler.post(()->{
   if(!value.isRouting()){state.remove("tbt");state.remove("driving");}
   JSONObject section=timed();put(section,"isRouting",value.isRouting());put(section,"naviMode",value.getNaviMode().name());update("routeState",section);
   Log.d("NoruNavigation","route active="+value.isRouting()+" mode="+value.getNaviMode().name());
  });}
  @Override public void onDestinationInfo(DestinationInfo value){handler.post(()->{
   JSONObject section=timed();put(section,"name",value.getName());put(section,"remainingDistanceM",value.getRemainDistance());put(section,"remainingTimeSeconds",value.getRemainTime());update("destination",section);
  });}
  @Override public void onNavigationStatus(NavigationStatus value){handler.post(()->{
   if(value==NavigationStatus.INACTIVE||value==NavigationStatus.FREE_DRIVE)clearRoute();
   update("status",json("updatedAt",System.currentTimeMillis(),"value",value.name()));
  });}
  @Override public void onRouteStarted(RouteStartInfo value){handler.post(()->routeEvent("started"));}
  @Override public void onRouteEnded(){handler.post(()->routeEvent("ended"));}
  @Override public void onRouteCancelled(){handler.post(()->routeEvent("cancelled"));}
  @Override public void onDestinationArrived(DestinationArrivedInfo value){handler.post(()->routeEvent("arrived"));}
  @Override public void onRoutingCompleted(){handler.post(()->{update("routeEvent",json("updatedAt",System.currentTimeMillis(),"value","routingCompleted"));requestState();});}
  @Override public void onError(NaviErrorCode value){handler.post(()->fail(value.name()));}
 };
}
