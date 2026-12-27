using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Drawing.Imaging;
using System.Windows.Forms;
using System.Threading;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Reflection;
[assembly: AssemblyTitle("掌控时间的神 · 桌面组件")]
[assembly: AssemblyProduct("掌控时间的神")]
[assembly: AssemblyVersion("1.3.6.0")]
namespace TimeGodWidgets {
 public class Position { public int x,y; }
 public class Element {
  public string kind,text,align,color;
  public float x,y,width,height,r,font,a;
  public int tier;
  public bool bold;
 }
 public class Drawing {
  public int w,h;
  public string photo;
  public Element[] elements;
 }
 public class View {
  public string[] enabled;
  public bool top;
  public Dictionary<string,Position> positions;
  public Dictionary<string,Drawing> panels;
 }
 class PanelForm:Form {
  readonly string size;
  readonly int w,h;
  Drawing panel;
  bool dragging;
  Point down,start;
  protected override CreateParams CreateParams {
   get {var cp=base.CreateParams;cp.ExStyle|=0x80000;return cp;}
  }
  [System.Runtime.InteropServices.DllImport("user32.dll",SetLastError=true)]
  static extern bool UpdateLayeredWindow(IntPtr hwnd,IntPtr dest,ref Point pos,ref Size size,IntPtr src,ref Point origin,int key,ref int blend,int flags);
  [System.Runtime.InteropServices.DllImport("gdi32.dll")]static extern IntPtr CreateCompatibleDC(IntPtr hdc);
  [System.Runtime.InteropServices.DllImport("gdi32.dll")]static extern bool DeleteDC(IntPtr hdc);
  [System.Runtime.InteropServices.DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr obj);
  [System.Runtime.InteropServices.DllImport("gdi32.dll")]static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
  public PanelForm(string k){
   size=k; k=k.Split('-')[0]; w=k=="small"?180:378;h=k=="large"?393:180;
   AutoScaleMode=AutoScaleMode.None;FormBorderStyle=FormBorderStyle.None;
   StartPosition=FormStartPosition.Manual;ClientSize=new Size(w,h);
   ShowInTaskbar=false;DoubleBuffered=true;Text="掌控时间的神 · 桌面组件";
   var menu=new ContextMenuStrip();
   menu.Items.Add("打开日历",null,delegate{Send("open");});
   menu.Items.Add("隐藏此组件",null,delegate{Send("hide");});
   ContextMenuStrip=menu;
   MouseDoubleClick+=delegate(object o,MouseEventArgs e){if(e.Button==MouseButtons.Left)Send("open");};
   MouseDown+=delegate(object o,MouseEventArgs e){
    if(e.Button!=MouseButtons.Left)return;
    start=Location;down=Cursor.Position;dragging=true;Capture=true;
   };
   MouseMove+=delegate{if(dragging)Location=new Point(start.X+Cursor.Position.X-down.X,start.Y+Cursor.Position.Y-down.Y);};
   MouseUp+=delegate{
    if(!dragging)return;
    dragging=false;Capture=false;
    if(Location!=start)Send("move");
   };
   FormClosing+=delegate(object o,FormClosingEventArgs e){
    if(e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Send("hide");}
   };
  }
  protected override bool ShowWithoutActivation { get{return true;} }
  void Send(string op){Console.WriteLine(op+" "+size+" "+Left+" "+Top);Console.Out.Flush();}
  public void Bind(View model,int offset,bool preview=false){
   panel=model.panels[size];TopMost=model.top;
   if(!dragging){
    var area=Screen.PrimaryScreen.WorkingArea;
    Position pos;
    var loc=new Point(area.Right-w-22,area.Top+20+offset);
    if(offset>0&&loc.Y+h>area.Bottom)loc=new Point(area.Right-404-w,area.Top+20);
    if(model.positions!=null&&model.positions.TryGetValue(size,out pos))loc=new Point(pos.x,pos.y);
    area=Screen.FromPoint(loc).WorkingArea;
    Location=new Point(Math.Max(area.Left,Math.Min(loc.X,area.Right-w)),Math.Max(area.Top,Math.Min(loc.Y,area.Bottom-h)));
   }
   if(!preview)PaintLayer();
  }
  static GraphicsPath Round(float x,float y,float width,float height,float radius){
   float r=Math.Min(radius*2,Math.Min(width,height));
   var p=new GraphicsPath();
   if(r<=0)p.AddRectangle(new RectangleF(x,y,width,height));
   else{
    p.AddArc(x,y,r,r,180,90);p.AddArc(x+width-r,y,r,r,270,90);
    p.AddArc(x+width-r,y+height-r,r,r,0,90);p.AddArc(x,y+height-r,r,r,90,90);
   }
   p.CloseFigure();return p;
  }
  void PaintLayer(){
   using(var bitmap=new Bitmap(w,h,PixelFormat.Format32bppPArgb)){
    using(var g=Graphics.FromImage(bitmap)){Draw(g);}
    var dc=CreateCompatibleDC(IntPtr.Zero);
    var handle=bitmap.GetHbitmap(Color.FromArgb(0));
    var previous=SelectObject(dc,handle);
    try{
     Point pos=Location,origin=Point.Empty;
     Size pixels=new Size(w,h);
     // AC_SRC_OVER, constant alpha 255, individual pixel alpha.
     int blend=0x01ff0000;
     if(!UpdateLayeredWindow(Handle,IntPtr.Zero,ref pos,ref pixels,dc,ref origin,0,ref blend,2))
      throw new System.ComponentModel.Win32Exception();
    }finally{SelectObject(dc,previous);DeleteObject(handle);DeleteDC(dc);}
   }
  }
  public void Draw(Graphics g){
   var saved=g.Save();
   g.SmoothingMode=SmoothingMode.AntiAlias;g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
   g.InterpolationMode=InterpolationMode.HighQualityBicubic;
   using(var path=Round(0,0,w,h,23))g.SetClip(path,CombineMode.Intersect);
   g.ScaleTransform((float)w/panel.w,(float)h/panel.h);
   foreach(var el in panel.elements){
    var bounds=new RectangleF(el.x,el.y,el.width,el.height);
    if(el.kind=="cat"){
     var file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"moods","cat-"+el.tier+".ico");
     if(!File.Exists(file))continue;
     var data=File.ReadAllBytes(file);
     int frame=6+16*(BitConverter.ToUInt16(data,4)-1);
     using(var bytes=new MemoryStream(data,BitConverter.ToInt32(data,frame+12),BitConverter.ToInt32(data,frame+8)))
     using(var img=Image.FromStream(bytes)){g.DrawImage(img,bounds);}
    }else if(el.kind=="photo"){
     try{
      using(var stream=new MemoryStream(Convert.FromBase64String(panel.photo)))
      using(var image=Image.FromStream(stream))g.DrawImage(image,bounds);
     }catch(ArgumentException){}catch(FormatException){}
    }else{
     var color=Color.FromArgb((int)Math.Round(el.a*255),ColorTranslator.FromHtml(el.color));
     using(var brush=new SolidBrush(color)){
      if(el.kind=="box"){
       using(var path=Round(el.x,el.y,el.width,el.height,el.r))g.FillPath(brush,path);
      }else{
       var align=el.align=="right"?StringAlignment.Far:el.align=="center"?StringAlignment.Center:StringAlignment.Near;
       using(var f=new Font("Microsoft YaHei UI",el.font,el.bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel))
       using(var fmt=new StringFormat(StringFormat.GenericTypographic)){
        fmt.FormatFlags|=StringFormatFlags.NoWrap|StringFormatFlags.NoClip;
        fmt.Trimming=StringTrimming.EllipsisCharacter;
        fmt.Alignment=align;fmt.LineAlignment=StringAlignment.Center;
        g.DrawString(el.text,f,brush,bounds,fmt);
       }
      }
     }
    }
   }
   g.Restore(saved);
  }
 }
 class MainApp:ApplicationContext {
  Control parent=new Control();
  Dictionary<string,PanelForm> windows=new Dictionary<string,PanelForm>();
  void Render(View v){
   int offset=0;
   foreach(string stale in windows.Keys.Where(key=>!v.enabled.Contains(key)).ToArray()){
    windows[stale].Dispose();windows.Remove(stale);
   }
   foreach(string s in v.enabled){
    PanelForm f;
    bool exists=windows.TryGetValue(s,out f);
    if(!v.panels.ContainsKey(s))continue;
    if(!exists)windows[s]=f=new PanelForm(s);
    f.Bind(v,offset);if(!exists)f.Show();offset+=f.Height+12;
   }
  }
  public MainApp(){
   var handle=parent.Handle;
   new Thread(delegate(){
    string line;
    try{
     while((line=Console.ReadLine())!=null){
      View v=new JavaScriptSerializer(){MaxJsonLength=12000000}.Deserialize<View>(line);
      parent.BeginInvoke((MethodInvoker)delegate{Render(v);});
     }
    }finally{parent.BeginInvoke((MethodInvoker)delegate{foreach(var f in windows.Values)f.Dispose();ExitThread();});}
   }){IsBackground=true}.Start();
  }
  [STAThread] static void Main(string[] args){
   Console.SetIn(new StreamReader(Console.OpenStandardInput(),Encoding.UTF8));
   Console.SetOut(new StreamWriter(Console.OpenStandardOutput(),new UTF8Encoding(false)){AutoFlush=true});
   Application.EnableVisualStyles();
   if(args.Length==2&&args[0]=="--preview"){
    var v=new JavaScriptSerializer(){MaxJsonLength=12000000}.Deserialize<View>(Console.ReadLine());
    using(var canvas=new Bitmap(994,418))using(var g=Graphics.FromImage(canvas)){
     g.Clear(Color.FromArgb(242,242,249));int x=12;
     foreach(var s in v.enabled)using(var f=new PanelForm(s)){
      if(!v.enabled.Contains(s))continue;
      f.Bind(v,0,true);g.ResetTransform();g.TranslateTransform(x,12);f.Draw(g);x+=f.Width+14;
     }
     canvas.Save(args[1],ImageFormat.Png);
    }return;
   }
   Application.Run(new MainApp());
  }
 }
}
