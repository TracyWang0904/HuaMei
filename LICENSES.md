# 素材授权记录

每加入一个字体、图片、音效、音乐，在下表记一行。未确认授权的素材不要放进仓库，一律用占位。

| 文件路径 | 来源 | 作者 | 授权类型 | 是否允许商用 |
|---|---|---|---|---|
| assets/fonts/ark-pixel-12px-zh_hans.woff2（许可证全文：assets/fonts/OFL-ark-pixel.txt） | https://github.com/TakWolf/ark-pixel-font（release 2026.11.10，12px proportional，简体中文） | TakWolf | SIL OFL 1.1 | 是 |
| assets/img/ui/*.png（computer、folder、documents、textfile、key、check、warning、error、cursor-arrow、cursor-hand、cursor-busy、file-text、file-image、folder-orange） | 项目负责人提供的矢量素材 `AI矢量.ai`（文件元数据描述为 “Computer windows interface, isolated icons… Vector in flat style”，看起来是图库素材）；从中裁剪导出 | 未知 | **未确认** | **未确认**。私下小范围分享可以，公开发布或上架前必须确认授权，否则替换 |
| assets/img/wallpaper-bliss.jpg | 项目负责人提供的 Windows XP 默认壁纸 “Bliss”（Charles O'Rear 摄影，版权由微软持有） | Charles O'Rear / Microsoft | **未获授权** | **否**。仅限私下小范围分享；公开发布或上架前必须替换 |
| assets/img/mac/*.svg（finder、launchpad、safari、messages、mail、photos、facetime、notes、calendar、contacts、reminders、settings、appstore、music、numbers、pages、keynote；由 tools/build-mac-icons.mjs 合成。trash.svg 为自绘） | https://github.com/ljmng7/macOS27-system-icons（从 macOS 27 系统应用提取的 .icon 文件，仓库无许可证） | Apple（提取者 ljmng7） | **未获授权**，版权属 Apple | **否**。项目负责人决定不商用，仅限私下小范围分享；公开发布或上架前必须替换 |
| assets/img/reporter-wallpaper.jpg | 项目负责人提供的红杉林图片（原图 13.webp，转成 jpg）；来源未知，看起来是影视或视频截图 | 未知 | **未确认** | **未确认**。私下小范围分享可以，公开发布或上架前必须确认或替换 |
| 桌面小组件、文件夹与文件图标、菜单栏苹果标志和状态图标（src/shell/deskicons.js） | 自绘 SVG；苹果标志是 Apple 商标的近似画法 | 本项目 | 自有（苹果标志商标属 Apple） | 仅限不商用；公开发布前换掉苹果标志 |

| assets/img/ui/{notes,recycle,globe,network,phone,winsetup,calendar,film,book2,find}.png | 项目负责人从老 Windows 界面截图里裁出的图标（来源未知，疑似 Windows 95/98 图标，微软版权） | 未知 / 可能是 Microsoft | **未确认** | **未确认**。私下小范围分享可以，公开发布或上架前必须替换 |
| assets/img/ui/disk.png | 同上 `AI矢量.ai`（光盘 Disk 图标）裁剪导出 | 未知 | **未确认** | **未确认**，同上 || assets/img/ui/{mail,weather,tasks}.png | 项目负责人提供的老 Windows 风格图标截图（站内信、天气、日程）；天气、日程按像素网格重绘放大，站内信去白底 | 未知 / 可能是 Microsoft | **未确认** | **未确认**，同上 |
| assets/img/ui/{music,project,txt}.png | 项目负责人提供的老 Windows 风格图标截图（音乐、项目记录、文本文件），按像素网格重绘 | 未知 / 可能是 Microsoft | **未确认** | **未确认**，同上 |
