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
 void save(){reports.set(index,description.getText().toString());persist();getPreferences(0).edit().putString("aircraft",aircraft.getText().toString()).putString("hangar",hangar.getText().toString()).putString("inspector",inspector.getText().toString()).apply();}
 void showReport(){number.setText("REPORTE N.º "+String.format(Locale.ROOT,"%03d",index+1));date.setText(dates.get(index));description.setText(reports.get(index));photo.setImageBitmap(photos.get(index));}
 void move(int n){save();if(index+n<0)return;if(index+n==reports.size())add();index+=n;persist();showReport();}
 @Override public void onCreate(Bundle b){super.onCreate(b);ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(1);root.setPadding(24,32,24,24);scroll.addView(root);setContentView(scroll);label("SEMAN     QUALITY REPORT");label("Gerencia de Calidad");aircraft=field("Aeronave");hangar=field("Hangar");inspector=field("Inspector de calidad");aircraft.setText(getPreferences(0).getString("aircraft",""));hangar.setText(getPreferences(0).getString("hangar",""));inspector.setText(getPreferences(0).getString("inspector",""));number=new TextView(this);root.addView(number);date=new TextView(this);root.addView(date);photo=new ImageView(this);photo.setAdjustViewBounds(true);root.addView(photo,new LinearLayout.LayoutParams(-1,240));button(root,"Tomar fotografía",()->launch(new Intent(MediaStore.ACTION_IMAGE_CAPTURE),10));label("Reporte");description=field("Descripción de la discrepancia");description.setMinLines(4);button(root,"🎙",()->{Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"es-PE");launch(i,11);});LinearLayout nav=new LinearLayout(this);root.addView(nav);button(nav,"←",()->move(-1));button(nav,"→",()->move(1));button(root,"Vista previa",()->pdf(false));button(root,"Generar PDF",()->{try{makePdf();Toast.makeText(this,"PDF generado",Toast.LENGTH_SHORT).show();}catch(Exception e){error(e);}});button(root,"Compartir",()->pdf(true));restore();showReport();}
 void launch(Intent i,int code){try{startActivityForResult(i,code);}catch(ActivityNotFoundException e){Toast.makeText(this,"Servicio no disponible en este dispositivo",Toast.LENGTH_LONG).show();}}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(result!=RESULT_OK||data==null)return;if(request==10&&data.getExtras()!=null){Object b=data.getExtras().get("data");if(b instanceof Bitmap){photos.set(index,(Bitmap)b);photo.setImageBitmap((Bitmap)b);persist();}}if(request==11){ArrayList<String> words=data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);if(words!=null&&!words.isEmpty())description.append((description.length()>0?" ":"")+words.get(0));}}
 void persist(){try{org.json.JSONArray a=new org.json.JSONArray();for(int i=0;i<reports.size();i++){org.json.JSONObject o=new org.json.JSONObject();o.put("text",reports.get(i));o.put("date",dates.get(i));Bitmap b=photos.get(i);if(b!=null){try(java.io.FileOutputStream f=openFileOutput("photo-"+i+".jpg",MODE_PRIVATE)){b.compress(Bitmap.CompressFormat.JPEG,95,f);}o.put("photo","photo-"+i+".jpg");}a.put(o);}getPreferences(0).edit().putString("reports",a.toString()).putInt("index",index).apply();}catch(Exception e){error(e);}}
 void restore(){try{org.json.JSONArray a=new org.json.JSONArray(getPreferences(0).getString("reports","[]"));for(int i=0;i<a.length();i++){org.json.JSONObject o=a.getJSONObject(i);reports.add(o.getString("text"));dates.add(o.getString("date"));photos.add(o.has("photo")?BitmapFactory.decodeFile(new java.io.File(getFilesDir(),o.getString("photo")).getPath()):null);}index=Math.max(0,Math.min(reports.size()-1,getPreferences(0).getInt("index",0)));}catch(Exception e){reports.clear();dates.clear();photos.clear();index=0;error(e);}if(reports.isEmpty())add();}
 void error(Exception e){Toast.makeText(this,"Error: "+e.getMessage(),Toast.LENGTH_LONG).show();}
 java.io.File makePdf() throws Exception {
 save(); android.graphics.pdf.PdfDocument doc=new android.graphics.pdf.PdfDocument();
 try {ArrayList<Integer> valid=new ArrayList<>();for(int i=0;i<reports.size();i++)if(!reports.get(i).trim().isEmpty()||photos.get(i)!=null)valid.add(i);
 if(valid.isEmpty())throw new IllegalStateException("No hay reportes");
 Paint p=new Paint(3);
 for(int start=0;start<valid.size();start+=3){android.graphics.pdf.PdfDocument.Page page=doc.startPage(new android.graphics.pdf.PdfDocument.PageInfo.Builder(595,842,start/3+1).create());Canvas cv=page.getCanvas();
 p.setColor(0xff174478);p.setTextSize(18);cv.drawText("SEMAN | Gerencia de Calidad",24,30,p);p.setColor(Color.BLACK);p.setTextSize(11);cv.drawText("Aeronave: "+aircraft.getText()+"   Hangar: "+hangar.getText(),24,50,p);cv.drawText("Inspector: "+inspector.getText(),24,66,p);
 for(int j=0;j<3&&start+j<valid.size();j++){int i=valid.get(start+j),y=80+j*246;p.setColor(Color.LTGRAY);cv.drawLine(24,y,571,y,p);p.setColor(Color.BLACK);p.setTextSize(11);cv.drawText("Reporte "+(i+1)+" | "+dates.get(i),24,y+16,p);
 Bitmap b=photos.get(i);if(b!=null){float scale=Math.min(245f/b.getWidth(),210f/b.getHeight());cv.drawBitmap(b,null,new RectF(24,y+25,24+b.getWidth()*scale,y+25+b.getHeight()*scale),p);}
 android.text.TextPaint tp=new android.text.TextPaint(3);tp.setTextSize(11);android.text.StaticLayout layout=android.text.StaticLayout.Builder.obtain(reports.get(i),0,reports.get(i).length(),tp,285).build();if(layout.getHeight()>210)throw new IllegalArgumentException("Reporte "+(i+1)+" demasiado largo para el formato");cv.save();cv.translate(280,y+25);layout.draw(cv);cv.restore();}
 doc.finishPage(page);}
 java.io.File f=new java.io.File(getCacheDir(),"QualityReport.pdf");try(java.io.FileOutputStream out=new java.io.FileOutputStream(f)){doc.writeTo(out);}return f;
 }finally{doc.close();}
 }
 void pdf(boolean share){try{java.io.File f=makePdf();if(share){android.net.Uri uri=androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".files",f);Intent i=new Intent(Intent.ACTION_SEND);i.setType("application/pdf");i.putExtra(Intent.EXTRA_STREAM,uri);i.setClipData(ClipData.newRawUri("PDF",uri));i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivity(Intent.createChooser(i,"Compartir PDF"));}else{ScrollView s=new ScrollView(this);LinearLayout l=new LinearLayout(this);l.setOrientation(1);s.addView(l);try(android.os.ParcelFileDescriptor fd=android.os.ParcelFileDescriptor.open(f,android.os.ParcelFileDescriptor.MODE_READ_ONLY);android.graphics.pdf.PdfRenderer renderer=new android.graphics.pdf.PdfRenderer(fd)){for(int n=0;n<renderer.getPageCount();n++){try(android.graphics.pdf.PdfRenderer.Page page=renderer.openPage(n)){Bitmap b=Bitmap.createBitmap(595,842,Bitmap.Config.ARGB_8888);b.eraseColor(Color.WHITE);page.render(b,null,null,android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);ImageView v=new ImageView(this);v.setImageBitmap(b);v.setAdjustViewBounds(true);l.addView(v);}}}new AlertDialog.Builder(this).setTitle("Vista preliminar").setView(s).setPositiveButton("Cerrar",null).show();}}catch(Exception e){error(e);}}
 @Override protected void onPause(){super.onPause();if(description!=null)save();}
}