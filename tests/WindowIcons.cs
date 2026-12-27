// Build along with Build/Clock.cs, /target:exe /main:TimeGod.CheckWindowIcons.
// Only load icon resources. This test never opens a window or contacts an app.
using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
namespace TimeGod {
 class CheckWindowIcons {
  [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr icon);
  static void Check(bool ok,string label){
   if(!ok)throw new Exception(label);
  }
  static int Entry(byte[] ico,int size){
   int n=BitConverter.ToUInt16(ico,4);
   for(int j=0;j<n;j++){
    int at=6+16*j;
    if(ico[at]==size && ico[at+1]==size)return BitConverter.ToInt32(ico,at+12);
   }
   throw new Exception("missing native ICO size "+size);
  }
  static void Verify(string folder,int tier,int size,byte[] ico){
   IntPtr h=WindowIcons.Load(folder,tier,size);
   Check(h!=IntPtr.Zero,"load "+tier+" at "+size);
   try{
    using(Icon src=Icon.FromHandle(h)){
     Check(src.Width==size&&src.Height==size,"unexpected width");
     using(Bitmap bits=src.ToBitmap()){
      int at=Entry(ico,size);
      int pixels=0,exact=0;
      for(int y=0;y<size;y++)for(int x=0;x<size;x++){
       int p=at+40+((size-y-1)*size+x)*4;
       if(ico[p+3]!=255)continue;
       var actual=bits.GetPixel(x,y);
       pixels++;
       if(actual.A==255&&actual.R==ico[p+2]&&actual.G==ico[p+1]&&actual.B==ico[p])exact++;
      }
      Check(pixels>size*size/4,"unexpected alpha");
      Check(pixels==exact,"resampled layer: tier="+tier+" size="+size+" match="+exact+"/"+pixels);
     }
    }
   }finally{DestroyIcon(h);}
  }
  static void Main(string[] args){
   string folder=Path.GetFullPath(args.Length==1?args[0]:"moods");
   int count=0;
   foreach(uint dpi in new uint[]{96,120,144,168,192}){
    int small=WindowIcons.Width(false,dpi),large=WindowIcons.Width(true,dpi);
    Console.WriteLine("DPI {0}: {1} / {2}",dpi,small,large);
    Check(small==dpi/6&&large==dpi/3,"DPI mismatch");
    for(int i=0;i<10;i++){
     byte[] ico=File.ReadAllBytes(Path.Combine(folder,"cat-"+i+".ico"));
     foreach(int size in new int[]{small,large,42}){
      Verify(folder,i,size,ico);count++;
     }
    }
   }
   Check(WindowIcons.Width(true,384)==96,"must use compact artwork");
   Check(WindowIcons.Matches("TimeGod","TimeGod"),"exact caption");
   Check(WindowIcons.Matches("TimeGod","TimeGod - Microsoft Edge"),"app suffix");
   Check(!WindowIcons.Matches("TimeGod","TimeGodx"),"unrelated title");
   Check(!WindowIcons.Matches("TimeGod","other - TimeGod"),"unrelated title");
   Console.WriteLine("PASS: "+count+" native HICON loads, every opaque pixel matches its source layer.");
  }
 }
}
