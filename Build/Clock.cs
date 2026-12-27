using System;
using System.IO;
using System.Text;
using System.Net;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Threading;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Reflection;
using System.Collections.Generic;
using System.Runtime.InteropServices;
[assembly: AssemblyTitle("掌控时间的神")]
[assembly: AssemblyProduct("掌控时间的神")]
[assembly: AssemblyVersion("1.3.6.0")]
[assembly: AssemblyFileVersion("1.3.6.1")]
namespace TimeGod {

 // Edge's app window has its own icon, separate from the tray and shortcut.
 // Supply original ICO layers here instead of scaling a tab-sized favicon.
 sealed class WindowIcons : IDisposable {
  const uint GetIcon=0x007f,SetIcon=0x0080;
  const int LargeWidth=11,SmallWidth=49;
  static readonly IntPtr MessageOnly=new IntPtr(-3);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string cls,string name);
  [DllImport("user32.dll")]
  static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint owner);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  static extern int GetWindowText(IntPtr hwnd,StringBuilder text,int size);
  [DllImport("user32.dll")]
  static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll")]
  static extern uint GetDpiForWindow(IntPtr hwnd);
  [DllImport("user32.dll")]
  static extern int GetSystemMetricsForDpi(int index,uint dpi);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  static extern IntPtr LoadImage(IntPtr instance,string file,uint type,int width,int height,uint flags);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)]
  static extern IntPtr SendMessageTimeout(IntPtr hwnd,uint msg,IntPtr kind,IntPtr value,uint flags,uint ms,out IntPtr reply);
  readonly string folder,profile,title;
  readonly Dictionary<int,IntPtr> icons=new Dictionary<int,IntPtr>();
  readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
  Process launched;
  int tier=7,quick;
  internal WindowIcons(string folder,string profile,string title){
   this.folder=folder;this.profile=profile;this.title=title;
   timer.Tick+=delegate{
    try{Refresh();}catch{ /* Keep the browser's normal icon if unavailable. */ }
    if(quick>0 && --quick==0)timer.Interval=3200;
   };
  }
  void Wake(){
   quick=8;timer.Interval=350;timer.Start();
  }
  internal void Track(Process process){
   // A second launch often hands off to a running instance and exits.
   if(launched==null||launched.HasExited){
    if(launched!=null)launched.Dispose();
    launched=process;
   }else process.Dispose();
   Wake();
  }
  internal void SetTier(int index){
   tier=index>=0&&index<=9?index:7;
   Wake();
  }
  static uint Owner(IntPtr hwnd){
   uint id;
   return hwnd!=IntPtr.Zero && GetWindowThreadProcessId(hwnd,out id)!=0?id:0;
  }
  uint Browser(){
   // Chromium's singleton is named for this installation's private profile.
   // Never select a window by title alone, even on a subsequent app launch.
   uint id=Owner(FindWindowEx(MessageOnly,IntPtr.Zero,"Chrome_MessageWindow",profile));
   if(launched!=null&&!launched.HasExited && (id==0||id==launched.Id))return (uint)launched.Id;
   if(id!=0)using(var b=Process.GetProcessById((int)id)){
    if(b.ProcessName=="msedge"||b.ProcessName=="chrome")return id;
   }
   return 0;
  }
  internal static int Width(bool big,uint dpi){
   int size;
   try{size=GetSystemMetricsForDpi(big?LargeWidth:SmallWidth,dpi);}
   catch(EntryPointNotFoundException){size=0;}
   if(size<=0)size=(int)Math.Round((big?32:16)*dpi/96.0);
   // The two largest ICO frames are full-body artwork intended for widgets.
   return Math.Min(96,Math.Max(16,size));
  }
  internal static IntPtr Load(string folder,int tier,int size){
   string file=Path.Combine(folder,"cat-"+tier+".ico");
   return LoadImage(IntPtr.Zero,file,1,size,size,0x10); // IMAGE_ICON, LR_LOADFROMFILE
  }
  internal static bool Matches(string expected,string caption){
   return caption==expected||caption.StartsWith(expected+" - ",StringComparison.Ordinal)||
    caption.StartsWith(expected+" – ",StringComparison.Ordinal);
  }
  void Refresh(){
   uint id=Browser();
   if(id==0)return;
   IntPtr hwnd=IntPtr.Zero;
   for(int i=0;i<256;i++){
    hwnd=FindWindowEx(IntPtr.Zero,hwnd,"Chrome_WidgetWin_1",null);
    if(hwnd==IntPtr.Zero)return;
    if(Owner(hwnd)!=id||!IsWindowVisible(hwnd))continue;
    var caption=new StringBuilder(256);
    GetWindowText(hwnd,caption,caption.Capacity);
    if(!Matches(title,caption.ToString()))continue;
    uint dpi;
    try{dpi=GetDpiForWindow(hwnd);}
    catch(EntryPointNotFoundException){dpi=96;}
    if(dpi==0)continue;
    if(Apply(hwnd,id,true,Width(true,dpi)))Apply(hwnd,id,false,Width(false,dpi));
   }
  }
  bool Apply(IntPtr hwnd,uint owner,bool big,int size){
   int key=tier*100+size;
   IntPtr icon,old;
   if(!icons.TryGetValue(key,out icon)){
    icon=Load(folder,tier,size);
    if(icon==IntPtr.Zero)return false;
    // Windows borrows this handle. Keep one per tier/size until the host
    // exits. Handles returned by WM_SETICON belong to the browser.
    icons.Add(key,icon);
   }
   var kind=new IntPtr(big?1:0);
   const uint flags=0x23; // BLOCK, ABORTIFHUNG, ERRORONEXIT
   if(Owner(hwnd)!=owner||SendMessageTimeout(hwnd,GetIcon,kind,IntPtr.Zero,flags,60,out old)==IntPtr.Zero)return false;
   if(old==icon)return true;
   return Owner(hwnd)==owner && SendMessageTimeout(hwnd,SetIcon,kind,icon,flags,60,out old)!=IntPtr.Zero;
  }
  public void Dispose(){
   timer.Stop();timer.Dispose();
   if(launched!=null)launched.Dispose();
  }
 }
 class Clock: ApplicationContext {
  static string root=AppDomain.CurrentDomain.BaseDirectory;
  static string data=Environment.GetEnvironmentVariable("TG_DATA")??Path.Combine(root,"data");
  static string port=Environment.GetEnvironmentVariable("TG_PORT")??"17895";
  static string title="掌控时间的神 · 开源版";
  static WindowIcons windowIcons;
  Process service;
  NotifyIcon tray;
  bool leaving=false,ready=false;
  static string p(string file){return Path.Combine(root,file);}
  [System.Runtime.InteropServices.DllImport("shell32.dll",CharSet=System.Runtime.InteropServices.CharSet.Unicode)]
  static extern void SHChangeNotify(int ev,uint flags,string path,IntPtr other);
  void Mood(int index){
   if(index< -1||index>9)return;
   if(windowIcons!=null)windowIcons.SetTier(index);
   string file=index<0?Application.ExecutablePath:p(@"moods\cat-"+index+".ico");
   try{
    var next=index<0?Icon.ExtractAssociatedIcon(file):new Icon(file,SystemInformation.SmallIconSize);
    var old=tray.Icon;tray.Icon=next;old.Dispose();
   }catch{}
   // Only refresh the existing shortcut for this exact installation.
   try{
    string link=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),title+".lnk");
    if(!File.Exists(link)||Environment.GetEnvironmentVariable("TG_TEST")!=null)return;
    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
    dynamic shortcut=shell.CreateShortcut(link);
    if(!String.Equals(shortcut.TargetPath,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))return;
    string old=shortcut.IconLocation;
    if(old.StartsWith(file+",",StringComparison.OrdinalIgnoreCase))return;
    shortcut.IconLocation=file+",0";shortcut.Save();
    SHChangeNotify(0x2000,0x0005,link,IntPtr.Zero);
   }catch{}
  }
  static void OpenWindow(){
   try{
    string token=File.ReadAllText(Path.Combine(data,"launch.key")).Trim();
    string where="http://127.0.0.1:"+port+"/#desk="+Uri.EscapeDataString(token);
    string[] locations={@"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe",@"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe",@"%LocalAppData%\Microsoft\Edge\Application\msedge.exe",@"%ProgramFiles%\Google\Chrome\Application\chrome.exe"};
    foreach(string file in locations){
     string browser=Environment.ExpandEnvironmentVariables(file);
     if(!File.Exists(browser))continue;
     // Browser app bounds are in logical pixels. Keep a small margin for window borders.
     Rectangle area=Screen.FromPoint(Cursor.Position).WorkingArea;
     float scale;
     using(Graphics g=Graphics.FromHwnd(IntPtr.Zero)){scale=96f/g.DpiX;}
     int width=(int)(area.Width*scale), height=(int)(area.Height*scale);
     int h=Math.Max(1,Math.Min(1094,height-12));
     int w=Math.Max(1,Math.Min(width-12,Math.Max(850,h)));
     string bounds=" --window-size="+w+","+h+" --window-position="+((int)(area.Left*scale)+(width-w)/2)+","+((int)(area.Top*scale)+(height-h)/2);
     var b=new ProcessStartInfo(browser,"--no-first-run --no-default-browser-check --disable-sync --disable-background-networking --disable-features=msEdgeSidebarV2 --user-data-dir=\""+Path.Combine(data,"window")+"\" --app=\""+where+"\""+bounds);
     b.UseShellExecute=false;
     var launched=Process.Start(b);
     if(launched!=null){
      if(windowIcons!=null)windowIcons.Track(launched);
      else launched.Dispose();
     }
     return;
    }
    Process.Start(where);
   }catch(Exception ex){MessageBox.Show("窗口启动失败，请稍后重试。\n"+ex.Message,title);}
  }
  ProcessStartInfo node(string command){
   return new ProcessStartInfo(p(@"runtime\node.exe"),"--no-warnings "+command){WorkingDirectory=root,UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardInput=true,RedirectStandardError=true};
  }
  void quit(){
   leaving=true;
   if(windowIcons!=null)windowIcons.Dispose();
   if(service!=null&&!service.HasExited){
    try{service.StandardInput.WriteLine("quit");service.StandardInput.Close();service.WaitForExit(2000);}catch{}
   }
   if(tray!=null){tray.Visible=false;tray.Dispose();}
   ExitThread();
  }
  Clock(){
   Directory.CreateDirectory(data);
   if(File.Exists(p(@"Updates\pending.tgu")))using(var u=Process.Start(node("update.mjs --apply"))){u.WaitForExit(20000);}
   if(Environment.GetEnvironmentVariable("TG_TEST")==null)
    windowIcons=new WindowIcons(p("moods"),Path.GetFullPath(Path.Combine(data,"window")),title);
   tray=new NotifyIcon(){Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath),Text=title+" · 双击打开",Visible=true};
   var menu=new ContextMenuStrip();
   menu.Items.Add("打开"+title,null,delegate{if(ready)OpenWindow();});
   menu.Items.Add("打开数据文件夹",null,delegate{Process.Start(data);});
   menu.Items.Add("退出并停止提醒",null,delegate{quit();});
   tray.ContextMenuStrip=menu;
   tray.DoubleClick+=delegate{if(ready)OpenWindow();};
   tray.BalloonTipClicked+=delegate{OpenWindow();};
   var control=new Control();var handle=control.Handle;
   service=new Process(){StartInfo=node("server.mjs --tray"),EnableRaisingEvents=true};
   service.OutputDataReceived+=(sender,args)=>{
    string s=args.Data;
    if(s==null||leaving)return;
    control.BeginInvoke((MethodInvoker)delegate{
     if(s.Contains("\"ready\"")){ready=true;OpenWindow();}
     if(s.Contains("\"mood\"")){
      var m=System.Text.RegularExpressions.Regex.Match(s,"\"tier\":(-?[0-9])\\}");
      if(m.Success)Mood(int.Parse(m.Groups[1].Value));
     }
     if(s.Contains("\"focused\""))tray.ShowBalloonTip(20000,"专注完成","这一段已经记好，起身活动一下吧。",ToolTipIcon.Info);
     if(s.Contains("\"coach\""))tray.ShowBalloonTip(25000,"猫神来敲门","好几天没打卡啦。想一起伸个懒腰吗？今天也可以选休息日。",ToolTipIcon.Info);
     if(s.Contains("\"remind\""))tray.ShowBalloonTip(30000,title,"有事项到提醒时间了，点击查看。",ToolTipIcon.Info);
    });
   };
   service.Exited+=delegate{
    if(!leaving)control.BeginInvoke((MethodInvoker)delegate{
     if(leaving)return;
     string err=service.StandardError.ReadToEnd();
     File.WriteAllText(Path.Combine(data,"startup.log"),err,Encoding.UTF8);
     MessageBox.Show("本地服务已停止。请检查端口 "+port+" 是否被占用，详情见 data\\startup.log。",title);quit();
    });
   };
   service.Start();service.BeginOutputReadLine();
   Microsoft.Win32.SystemEvents.SessionEnding+=delegate{quit();};
  }
  static int Certificate(string address,string file){
   var ip=IPAddress.Parse(address);
   using(var rsa=new RSACng(2048)){
    var req=new CertificateRequest("CN="+address,rsa,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
    var san=new SubjectAlternativeNameBuilder();
    san.AddIpAddress(ip);req.CertificateExtensions.Add(san.Build());
    req.CertificateExtensions.Add(new X509BasicConstraintsExtension(false,false,0,true));
    req.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.DigitalSignature|X509KeyUsageFlags.KeyEncipherment,true));
    req.CertificateExtensions.Add(new X509EnhancedKeyUsageExtension(new OidCollection{new Oid("1.3.6.1.5.5.7.3.1")},false));
    using(var cert=req.CreateSelfSigned(DateTimeOffset.UtcNow.AddMinutes(-10),DateTimeOffset.UtcNow.AddDays(180))){
     File.WriteAllBytes(file+".cer",cert.Export(X509ContentType.Cert));
     File.WriteAllBytes(file+".pfx",cert.Export(X509ContentType.Pfx,""));
    }
   }return 0;
  }
  [STAThread] static int Main(string[] args){
   if(args.Length==3&&args[0]=="--cert"){
    try{return Certificate(args[1],args[2]);}catch{return 1;}
   }
   bool first;
   using(var m=new Mutex(true,@"Local\TimeGodWindow-"+port,out first)){
    if(!first){OpenWindow();return 0;}
    Application.EnableVisualStyles();
    try{Application.Run(new Clock());}catch(Exception ex){MessageBox.Show(ex.Message,title);return 1;}
   }
   return 0;
  }
 }
}
