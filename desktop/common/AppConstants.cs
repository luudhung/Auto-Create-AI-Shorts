using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace LdhVideo;

internal static class AppConstants
{
	public const string TEN = "Nhịp Clip AI";

	public const string PHIEN_BAN = "";

	public const string HANG = "LUU DINH HUNG";

	public const string TEN_EXE = "NhipClipAI.exe";

	public const string TEN_GO = "Uninstall.exe";

	public const string TEN_LOI_TAT = "Nhịp Clip AI.lnk";

	public const string TEN_LOI_TAT_CU = TEN_LOI_TAT;

	public const string LUAT_TUONG_LUA = "LuuDinhHungClipAI";

	public const string KHOA_GO = "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\LuuDinhHungClipAI";

	public const string MUTEX = "Local\\LuuDinhHungClipAI.LauncherContext";

	public const string SK_MO = "Local\\LuuDinhHungClipAI.Mo";

	public const string SK_THOAT = "Local\\LuuDinhHungClipAI.Thoat";

	public const int CONG_MAC_DINH = 7817;

	private static string Local => Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

	public static string ThuMucCai => Path.Combine(Local, "Programs", "LuuDinhHungClipAI");

	public static string ThuMucDuLieu
	{
		get
		{
			string environmentVariable = Environment.GetEnvironmentVariable("LDH_DATA_DIR");
			if (!string.IsNullOrEmpty(environmentVariable))
			{
				return environmentVariable;
			}
			return Path.Combine(Local, "LuuDinhHungClipAI", "data");
		}
	}

	public static string LoiTatManHinh => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Nhịp Clip AI.lnk");

	public static string LoiTatMenu => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Nhịp Clip AI.lnk");

	public static string LoiTatKhoiDong => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "Nhịp Clip AI.lnk");
}
