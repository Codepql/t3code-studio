import { execFileSync } from 'node:child_process';

export const ownerQueryScript = String.raw`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class StudioFileUsers {
 [StructLayout(LayoutKind.Sequential)] public struct Key {
   public int id; public System.Runtime.InteropServices.ComTypes.FILETIME start;
 }
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public struct Info {
   public Key process;
   [MarshalAs(UnmanagedType.ByValTStr,SizeConst=256)] public string name;
   [MarshalAs(UnmanagedType.ByValTStr,SizeConst=64)] public string service;
   public int type; public uint status,session; public int restartable;
 }
 [DllImport("rstrtmgr.dll",CharSet=CharSet.Unicode)] static extern int RmStartSession(out uint h,int flags,System.Text.StringBuilder key);
 [DllImport("rstrtmgr.dll",CharSet=CharSet.Unicode)] static extern int RmRegisterResources(uint h,uint n,string[] files,uint apps,IntPtr list,uint services,IntPtr names);
 [DllImport("rstrtmgr.dll",CharSet=CharSet.Unicode)] static extern int RmGetList(uint h,out uint needed,ref uint n,[In,Out] Info[] rows,ref uint reboot);
 [DllImport("rstrtmgr.dll")] static extern int RmEndSession(uint h);
 public static Info[] Query(string file) {
   uint h,need,n=0,reboot=0;
   if (RmStartSession(out h,0,new System.Text.StringBuilder(33))!=0) throw new Exception();
   try {
     if (RmRegisterResources(h,1,new[]{file},0,IntPtr.Zero,0,IntPtr.Zero)!=0) throw new Exception();
     Info[] rows=null;
     for (int i=0;i<4;i++) {
       int rc=RmGetList(h,out need,ref n,rows,ref reboot);
       if (rc==0) { Array.Resize(ref rows,(int)n); return rows; }
       if (rc!=234) throw new Exception();
       n=need; rows=new Info[n];
     }
     throw new Exception();
   } finally { RmEndSession(h); }
 }
}
'@
foreach ($item in [StudioFileUsers]::Query($env:STUDIO_RESOURCE)) {
  $process=Get-Process -Id $item.process.id -ErrorAction SilentlyContinue
  if ($process) { Write-Output "$($process.ProcessName).exe (PID $($process.Id))" }
}
`;

export function fileUsers(target) {
  if (process.platform !== 'win32') return null;
  try {
    return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',ownerQueryScript],{
      windowsHide:true,encoding:'utf8',timeout:8000,stdio:['ignore','pipe','ignore'],
      env:{...process.env,STUDIO_RESOURCE:target},
    }).trim().split(/\r?\n/).filter(Boolean);
  } catch { return null; }
}

export function replacementError(target, code) {
  const owners = fileUsers(target);
  if (owners?.length) return Error('资源未替换。占用 server.asar 的程序：' + owners.join('、') +
    '。请保存工作，正常退出上述程序后重试。');
  const hint = code === 'EACCES' || code === 'EPERM' ? '可能没有写入权限，请检查目录权限或文件保护。' : '请检查文件占用后重试。';
  return Error('资源未替换。' + (owners ? '未找到持有进程。' : '无法查询持有进程。') + hint);
}
