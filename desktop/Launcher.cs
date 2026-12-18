// Steam installs this launcher only. Authentication and account storage stay
// in the user's normal browser. Never accept URLs or browser flags from argv.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyTitle("Afterwish")]
[assembly: AssemblyProduct("Afterwish")]
[assembly: AssemblyCompany("STUNNED Games")]

internal static class Launcher
{
    private const string Game = "https://afterwish.stunnedgames.net/";
    private delegate bool EnumCallback(IntPtr window, IntPtr data);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumCallback callback, IntPtr data);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr window);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr window, StringBuilder title, int max);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);

    private static IEnumerable<string> Browsers()
    {
        foreach (string relative in new [] { @"Google\Chrome\Application\chrome.exe", @"Microsoft\Edge\Application\msedge.exe" })
        foreach (var folder in new [] { Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.LocalApplicationData })
        {
            string basePath = Environment.GetFolderPath(folder);
            if (String.IsNullOrEmpty(basePath)) continue;
            string file = Path.Combine(basePath, relative);
            if (File.Exists(file)) yield return file;
        }
    }

    // Chromium may hand the window to an existing browser process. Follow
    // just this game window, never wait on or close someone's other tabs.
    private static bool OpenGame(string browser)
    {
        var existing = new HashSet<IntPtr>();
        EnumWindows(delegate(IntPtr w, IntPtr d) { existing.Add(w); return true; }, IntPtr.Zero);
        using (var process = Process.Start(new ProcessStartInfo(browser, "--app=" + Game) { UseShellExecute=false }))
        {
            if (process == null) return false;
            IntPtr game = IntPtr.Zero;
            uint browserPid = 0;
            for (int i = 0; i < 120 && game == IntPtr.Zero; i++)
            {
                Thread.Sleep(250);
                EnumWindows(delegate(IntPtr w, IntPtr d) {
                    if (existing.Contains(w) || !IsWindowVisible(w)) return true;
                    var title = new StringBuilder(256);
                    GetWindowText(w, title, title.Capacity);
                    if (!title.ToString().StartsWith("Afterwish", StringComparison.OrdinalIgnoreCase)) return true;
                    uint pid;
                    GetWindowThreadProcessId(w, out pid);
                    try {
                        using (var owner = Process.GetProcessById((int)pid))
                            if (!String.Equals(owner.ProcessName,Path.GetFileNameWithoutExtension(browser),StringComparison.OrdinalIgnoreCase)) return true;
                    } catch (ArgumentException) { return true; }
                    game = w;
                    browserPid = pid;
                    return false;
                }, IntPtr.Zero);
            }
            while (game != IntPtr.Zero && IsWindow(game))
            {
                uint pid;
                GetWindowThreadProcessId(game, out pid);
                if (pid != browserPid) break;
                Thread.Sleep(1000);
            }
            return true;
        }
    }

    [STAThread]
    private static int Main(string[] args)
    {
        bool check = args.Length == 1 && args[0] == "--check";
        foreach (var browser in Browsers())
        {
            if (check) return 0;
            try { if (OpenGame(browser)) return 0; }
            catch (System.ComponentModel.Win32Exception) { }
            catch (FileNotFoundException) { }
        }
        if (check) return 2;
        try {
            Process.Start(new ProcessStartInfo(Game) { UseShellExecute=true });
            return 0;
        } catch (System.ComponentModel.Win32Exception) {
            MessageBox.Show("Open " + Game + " in Chrome or Edge to play.", "Afterwish");
            return 1;
        }
    }
}
