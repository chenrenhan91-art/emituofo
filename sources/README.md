# 经文底本与制作说明

佛教经文下载于 2026-09-07，来自 CBETA 官方 `cbeta-org/xml-p5` 仓库。原始 XML（含完整出版、来源和使用说明）保存在 `cbeta/`，每篇来源文件的 SHA-256 记录于 `data/sutras.json`。

| 页面篇目 | 底本 | 收录范围 |
| --- | --- | --- |
| 观音心经 | T08n0251，玄奘译 | 经文正文全文（260 字），不含后代序文 |
| 北斗经 | 《正统道藏》洞神部本文类 | 《太上玄灵北斗本命延生真经》全文（2,414 字），版本说明见下 |
| 金刚经 | T08n0235，鸠摩罗什译 | 经文正文全文，不混入卷末附加真言 |
| 大悲咒 | T20n1060，伽梵达摩译 | 0107b25–0107c25 的完整陀罗尼，底本分为 82 句；不冒充整部《大悲心陀罗尼经》 |
| 普门品 | T09n0262，鸠摩罗什译 | 第二十五品全文，包括重颂偈与结尾 |
| 阿弥陀经 | T12n0366，鸠摩罗什译 | 经文正文全文，不混入卷末往生咒 |
| 八大人觉经 | T17n0779，安世高译 | 经文正文全文 |
| 地藏经 | T13n0412，实叉难陀译 | 上下二卷、十三品全文 |
| 法华经 | T09n0262，鸠摩罗什译 | 二十八品全文，排除后代插入序文 |

下载 URL 格式：`https://raw.githubusercontent.com/cbeta-org/xml-p5/master/T/T08/T08n0251.xml`（册号、经号相应替换）。在线阅读入口已显示于每篇经文下。

《北斗经》据[《道藏》第十一册，第346–348页影印本](https://www.daoist.org/BookSearch%28test%29/list016/11-346.pdf)录入，存于 `daozang/beidou.txt`。以“尔时太上老君”起，以“信受奉行”止，保留星君名号下的地支小注。影印文件第4页已是下一篇《太上玄灵北斗本命长生妙经》。按上下文加标点，异体字用通行字，未附加开经仪轨。另行参校[维基文库所录异文](https://zh.wikisource.org/w/index.php?oldid=7910829)，如“尽凭生百福”“上台虚精开德星君”等依影印页。六节导航由编者所加，不进入正文或音频。生僻星名保留原字，合成输入另用同音字。经文中的福祸与延生叙述属于道教信仰内容。

CBETA 经文处理仅做繁简转换、按原标点分段，以及把咒文全角空格转换为诵读标点。原底本异体字保留，因此“揭帝／般罗／莎婆诃”等字形可能不同于常见流通本。校勘注、序文、卷名和附加仪轨不作为正文诵读。原始 XML 的出版说明要求非商业使用时保留文件头；本项目随附完整来源文件头及署名。

拼音由 pypinyin 生成，附加佛教词汇读音词典，逐字对齐。采用普通话标调，不是梵语复原，也不是某一寺院的唱诵音系。“一、不”等采用基本声调，实际语流可能变调。生僻字和特殊读音的合成输入替换仅作用于音频，不改变页面正文。AI 语音不能替代佛教语音专家的逐字审订。

语音：Microsoft Xiaoxiao Neural，速度 -18%，保持原音高，整段连续合成以保留语气和标点停顿，段间额外停顿 500 ms。每个音频文件名包含正文、发音输入与声音配置的内容摘要；`audio/verses.json` 保存逐段正文、合成输入与文件 SHA-256，避免沿用旧序号录音。

注释：全库1416段均配逐段白话说明，其中《北斗经》49段、《地藏经》216段、《法华经》871段、《胎藏界九方便》63段；两部长经另保留41品导读。注释为原创学习辅助，不替代原典或完整白话译本。`verse_notes.hashes.json` 与 `long_sutra_notes.json` 将逐段解释绑定到正文摘要；构建拒绝遗漏、空白或摘要错位。`chapter_guides.json` 的原文锚点在每次构建时校验。法华经第二十五品复用普门品同段注释。

《胎藏界九方便》采用用户于2026-09-09提供的全文，保存在 `user/taizang_nine.json`，不标为CBETA底本。正文保留原有字词（包括“无暇秽”“皆徒因众生”），清理HTML空格编码并按偈句添加标点；仪轨提示与九方便标题一并保留。逐段生成普通话拼音、白话说明和晓晓女声，长句增添呼吸停顿。校验逐行核对汉字次序与注释，并核对音频清单。

网页在 `data/sutras.js` 中保留目录和短篇，按需载入 `data/ksitigarbha_sutra.js` 和 `data/lotus_sutra.js`。完整的校验和合成数据保存在 `data/sutras.json`。两个生僻字字体文件 `assets/rare-*.woff` 是 [Hanazono 20170904](https://deb.debian.org/debian/pool/main/f/fonts-hanazono/) 的 34 字子集，采用 [Hanazono Font License](../assets/hanazono-license.txt)。

## 重建

新增音频后再次构建，写入各篇的时长估算与离线下载大小。

```sh
python3 -m pip install -r scripts/requirements.txt
python3 scripts/build_corpus.py
python3 scripts/gen_chant.py
python3 scripts/build_corpus.py
python3 scripts/verify_corpus.py
python3 scripts/test_annotations.py
node scripts/test_playback.cjs
```

在可用 Playwright 和 Chromium 的环境中，用本地 HTTP 服务提供项目根目录，运行 `node scripts/test_reader.cjs http://127.0.0.1:8374/` 进行浏览器回归测试。

验证涵盖正文与底本全部汉字顺序一致、拼音逐字对齐、音频清单／摘要一致、全部音频可解码。抽样自动语音识别仅辅助发现读音问题，不等于真人审听。确认全部音频生成且验证通过后，才可部署。
