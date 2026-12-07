package pe.qualityreport.app;
import android.app.*;
import android.os.*;
import android.content.*;
import android.graphics.*;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.view.*;
import android.widget.*;
import java.util.*;
public class MainActivity extends Activity {
 EditText aircraft,hangar,inspector,description; TextView number,date; ImageView photo; int index=0; ArrayList<String> reports=new ArrayList<>(); ArrayList<Bitmap> photos=new ArrayList<>(); ArrayList<String> dates=new ArrayList<>();
 String now(){return new java.text.SimpleDateFormat("dd/MM/yyyy HH:mm:ss",Locale.getDefault()).format(new Date());}
 void add(){reports.add("");photos.add(null);dates.add(now());}
 LinearLayout root;
 void label(String s){TextView t=new TextView(this);t.setText(s);root.addView(t);}
 EditText field(String hint){EditText e=new EditText(this);e.setHint(hint);root.addView(e);return e;}
 Button button(LinearLayout parent,String s,Runnable action){Button b=new Button(this);b.setText(s);parent.addView(b);b.setOnClickListener(v->action.run());return b;}
 void save(){reports.set(index,description.getText().toString());getPreferences(0).edit().putString("aircraft",aircraft.getText().toString()).putString("hangar",hangar.getText().toString()).putString("inspector",inspector.getText().toString()).apply();}
 void showReport(){number.setText("REPORTE N.º "+String.format(Locale.ROOT,"%03d",index+1));date.setText(dates.get(index));description.setText(reports.get(index));photo.setImageBitmap(photos.get(index));}
 void move(int n){save();if(index+n<0)return;if(index+n==reports.size())add();index+=n;showReport();}
 @Override public void onCreate(Bundle b){super.onCreate(b);ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(1);root.setPadding(24,32,24,24);scroll.addView(root);setContentView(scroll);label("SEMAN     QUALITY REPORT");label("Gerencia de Calidad");aircraft=field("Aeronave");hangar=field("Hangar");inspector=field("Inspector de calidad");aircraft.setText(getPreferences(0).getString("aircraft",""));hangar.setText(getPreferences(0).getString("hangar",""));inspector.setText(getPreferences(0).getString("inspector",""));number=new TextView(this);root.addView(number);date=new TextView(this);root.addView(date);photo=new ImageView(this);photo.setAdjustViewBounds(true);root.addView(photo,new LinearLayout.LayoutParams(-1,240));button(root,"Tomar fotografía",()->launch(new Intent(MediaStore.ACTION_IMAGE_CAPTURE),10));label("Reporte");description=field("Descripción de la discrepancia");description.setMinLines(4);button(root,"🎙",()->{Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"es-PE");launch(i,11);});LinearLayout nav=new LinearLayout(this);root.addView(nav);button(nav,"←",()->move(-1));button(nav,"→",()->move(1));add();showReport();}
 void launch(Intent i,int code){try{startActivityForResult(i,code);}catch(ActivityNotFoundException e){Toast.makeText(this,"Servicio no disponible en este dispositivo",Toast.LENGTH_LONG).show();}}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(result!=RESULT_OK||data==null)return;if(request==10&&data.getExtras()!=null){Object b=data.getExtras().get("data");if(b instanceof Bitmap){photos.set(index,(Bitmap)b);photo.setImageBitmap((Bitmap)b);}}if(request==11){ArrayList<String> words=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);if(words!=null&&!words.isEmpty())description.append((description.length()>0?" ":"")+words.get(0));}}
 @Override protected void onPause(){super.onPause();if(description!=null)save();}
}