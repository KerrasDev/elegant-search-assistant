/**
 * بيانات سجل المحركات — مولدة ميكانيكيًا من المصدر الأصلي (لا تحرير يدوي).
 * المصدر: reference/original-repo/Google & Baidu Switcher.user.js — listSite L1173-1546 + engineMap L1556-1574 + @match L24-236 + آليات الفك L1040-1084
 * المولد: scripts/gen-engine-data.py — أي تعديل يذهب للمولد ثم إعادة التوليد.
 *
 * بيانات صرفة JSON-serializable (مواصفة engine-def §1/§5): لا دوال، لا CSS واجهة،
 * لا مراجع DOM. القيم الحرفية من المصدر؛ المشتقات ميكانيكية موثقة؛ الافتراضات
 * الثلاثة (yandex/startpage الديناميكية، bing التمييز الشرطي) بعلامة ⚠️ داخل notes.
 */

export const RAW_ENGINE_DATA = {
  "source": "reference/original-repo/Google & Baidu Switcher.user.js — listSite L1173-1546 + engineMap L1556-1574 + @match L24-236 + آليات الفك L1040-1084",
  "generatedBy": "scripts/gen-engine-data.py — لا تُعدل يدويًا؛ أعد التوليد",
  "originalSiteTypeIds": {
    "google": 2,
    "kaifa": 10,
    "baidu": 1,
    "bing": 3,
    "duckduckgo": 4,
    "sogou": 5,
    "qwant": 6,
    "yandex": 7,
    "so360": 8,
    "toutiao": 9,
    "ecosia": 11,
    "yahoo": 12,
    "info": 13,
    "startpage": 14,
    "brave": 15,
    "mojeek": 16,
    "searxng": 17,
    "kagi": 18
  },
  "detectionOrder": [
    "google",
    "kaifa",
    "baidu",
    "bing",
    "duckduckgo",
    "sogou",
    "qwant",
    "yandex",
    "so360",
    "toutiao",
    "ecosia",
    "yahoo",
    "info",
    "startpage",
    "brave",
    "mojeek",
    "searxng",
    "kagi"
  ],
  "genericInputSelector": "input#kw[name^=\"w\"],input[name=\"q\"]:not([type=\"hidden\"]),input[name=\"text\"][type=\"text\"],input#q[name=\"query\"],input[name=\"query\"][class$=\"query\"]:not([id*=\"bottom\"]),input.input-search[type=\"search\"],input[type=\"search\"][class*=\"input\"],#search-box-container input[class~=\"ant-input\"],input#yschsp[name=\"p\"],textarea#sb_form_q[name=\"q\"],textarea[jsname][name=\"q\"],textarea#search-input-textarea",
  "searchKeys": [
    "wd",
    "word",
    "query",
    "q",
    "text",
    "keyword",
    "p"
  ],
  "imageSwitching": {
    "google": {
      "imageType": [
        "2"
      ],
      "splitTypeName": "udm"
    },
    "kaifa": {
      "imageType": [],
      "splitTypeName": ""
    },
    "baidu": {
      "imageType": [
        "baiduimage",
        "baiduimagedetail"
      ],
      "splitTypeName": [
        "tn",
        "pd"
      ]
    },
    "bing": {
      "imageType": [
        "images"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "duckduckgo": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "ia"
    },
    "sogou": {
      "imageType": [
        "pics",
        "d",
        "v"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "qwant": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "t"
    },
    "yandex": {
      "imageType": [
        "images"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "so360": {
      "imageType": [
        "i"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "toutiao": {
      "imageType": [
        "atlas"
      ],
      "splitTypeName": "pd"
    },
    "ecosia": {
      "imageType": [
        "images"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "yahoo": {
      "imageType": [
        "images"
      ],
      "splitTypeName": null
    },
    "info": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "qc"
    },
    "startpage": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "cat"
    },
    "brave": {
      "imageType": [
        "images"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    },
    "mojeek": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "fmt"
    },
    "searxng": {
      "imageType": [
        "images"
      ],
      "splitTypeName": "categories"
    },
    "kagi": {
      "imageType": [
        "images"
      ],
      "splitTypeName": {
        "split": "/",
        "index": 1
      }
    }
  },
  "engines": [
    {
      "id": "google",
      "originalSiteTypeId": 2,
      "originalButtonName": "𝐆𝐨𝐨𝐠𝐥𝐞",
      "originalHostName": "www.google.com",
      "name": "Google",
      "order": 2,
      "domains": [
        "google.com"
      ],
      "matchPatterns": [
        "*://*.google.ad/search?*",
        "*://*.google.ae/search?*",
        "*://*.google.al/search?*",
        "*://*.google.am/search?*",
        "*://*.google.as/search?*",
        "*://*.google.at/search?*",
        "*://*.google.az/search?*",
        "*://*.google.ba/search?*",
        "*://*.google.be/search?*",
        "*://*.google.bf/search?*",
        "*://*.google.bg/search?*",
        "*://*.google.bi/search?*",
        "*://*.google.bj/search?*",
        "*://*.google.bs/search?*",
        "*://*.google.bt/search?*",
        "*://*.google.by/search?*",
        "*://*.google.ca/search?*",
        "*://*.google.cat/search?*",
        "*://*.google.cd/search?*",
        "*://*.google.cf/search?*",
        "*://*.google.cg/search?*",
        "*://*.google.ch/search?*",
        "*://*.google.ci/search?*",
        "*://*.google.cl/search?*",
        "*://*.google.cm/search?*",
        "*://*.google.cn/search?*",
        "*://*.google.co.ao/search?*",
        "*://*.google.co.bw/search?*",
        "*://*.google.co.ck/search?*",
        "*://*.google.co.cr/search?*",
        "*://*.google.co.id/search?*",
        "*://*.google.co.il/search?*",
        "*://*.google.co.in/search?*",
        "*://*.google.co.jp/search?*",
        "*://*.google.co.ke/search?*",
        "*://*.google.co.kr/search?*",
        "*://*.google.co.ls/search?*",
        "*://*.google.co.ma/search?*",
        "*://*.google.co.mz/search?*",
        "*://*.google.co.nz/search?*",
        "*://*.google.co.th/search?*",
        "*://*.google.co.tz/search?*",
        "*://*.google.co.ug/search?*",
        "*://*.google.co.uk/search?*",
        "*://*.google.co.uz/search?*",
        "*://*.google.co.ve/search?*",
        "*://*.google.co.vi/search?*",
        "*://*.google.co.za/search?*",
        "*://*.google.co.zm/search?*",
        "*://*.google.co.zw/search?*",
        "*://*.google.com/search?*",
        "*://*.google.com.af/search?*",
        "*://*.google.com.ag/search?*",
        "*://*.google.com.ar/search?*",
        "*://*.google.com.au/search?*",
        "*://*.google.com.bd/search?*",
        "*://*.google.com.bh/search?*",
        "*://*.google.com.bn/search?*",
        "*://*.google.com.bo/search?*",
        "*://*.google.com.br/search?*",
        "*://*.google.com.bz/search?*",
        "*://*.google.com.co/search?*",
        "*://*.google.com.cu/search?*",
        "*://*.google.com.cy/search?*",
        "*://*.google.com.do/search?*",
        "*://*.google.com.ec/search?*",
        "*://*.google.com.eg/search?*",
        "*://*.google.com.et/search?*",
        "*://*.google.com.fj/search?*",
        "*://*.google.com.gh/search?*",
        "*://*.google.com.gi/search?*",
        "*://*.google.com.gt/search?*",
        "*://*.google.com.hk/search?*",
        "*://*.google.com.jm/search?*",
        "*://*.google.com.kh/search?*",
        "*://*.google.com.kw/search?*",
        "*://*.google.com.lb/search?*",
        "*://*.google.com.ly/search?*",
        "*://*.google.com.mm/search?*",
        "*://*.google.com.mt/search?*",
        "*://*.google.com.mx/search?*",
        "*://*.google.com.my/search?*",
        "*://*.google.com.na/search?*",
        "*://*.google.com.ng/search?*",
        "*://*.google.com.ni/search?*",
        "*://*.google.com.np/search?*",
        "*://*.google.com.om/search?*",
        "*://*.google.com.pa/search?*",
        "*://*.google.com.pe/search?*",
        "*://*.google.com.pg/search?*",
        "*://*.google.com.ph/search?*",
        "*://*.google.com.pk/search?*",
        "*://*.google.com.pr/search?*",
        "*://*.google.com.py/search?*",
        "*://*.google.com.qa/search?*",
        "*://*.google.com.sa/search?*",
        "*://*.google.com.sb/search?*",
        "*://*.google.com.sg/search?*",
        "*://*.google.com.sl/search?*",
        "*://*.google.com.sv/search?*",
        "*://*.google.com.tj/search?*",
        "*://*.google.com.tr/search?*",
        "*://*.google.com.tw/search?*",
        "*://*.google.com.ua/search?*",
        "*://*.google.com.uy/search?*",
        "*://*.google.com.vc/search?*",
        "*://*.google.com.vn/search?*",
        "*://*.google.cv/search?*",
        "*://*.google.cz/search?*",
        "*://*.google.de/search?*",
        "*://*.google.dj/search?*",
        "*://*.google.dk/search?*",
        "*://*.google.dm/search?*",
        "*://*.google.dz/search?*",
        "*://*.google.ee/search?*",
        "*://*.google.es/search?*",
        "*://*.google.fi/search?*",
        "*://*.google.fm/search?*",
        "*://*.google.fr/search?*",
        "*://*.google.ga/search?*",
        "*://*.google.ge/search?*",
        "*://*.google.gg/search?*",
        "*://*.google.gl/search?*",
        "*://*.google.gm/search?*",
        "*://*.google.gr/search?*",
        "*://*.google.gy/search?*",
        "*://*.google.hn/search?*",
        "*://*.google.hr/search?*",
        "*://*.google.ht/search?*",
        "*://*.google.hu/search?*",
        "*://*.google.ie/search?*",
        "*://*.google.im/search?*",
        "*://*.google.iq/search?*",
        "*://*.google.is/search?*",
        "*://*.google.it/search?*",
        "*://*.google.je/search?*",
        "*://*.google.jo/search?*",
        "*://*.google.kg/search?*",
        "*://*.google.ki/search?*",
        "*://*.google.kz/search?*",
        "*://*.google.la/search?*",
        "*://*.google.li/search?*",
        "*://*.google.lk/search?*",
        "*://*.google.lt/search?*",
        "*://*.google.lu/search?*",
        "*://*.google.lv/search?*",
        "*://*.google.md/search?*",
        "*://*.google.me/search?*",
        "*://*.google.mg/search?*",
        "*://*.google.mk/search?*",
        "*://*.google.ml/search?*",
        "*://*.google.mn/search?*",
        "*://*.google.mu/search?*",
        "*://*.google.mv/search?*",
        "*://*.google.mw/search?*",
        "*://*.google.ne/search?*",
        "*://*.google.nl/search?*",
        "*://*.google.no/search?*",
        "*://*.google.nr/search?*",
        "*://*.google.nu/search?*",
        "*://*.google.pl/search?*",
        "*://*.google.pn/search?*",
        "*://*.google.ps/search?*",
        "*://*.google.pt/search?*",
        "*://*.google.ro/search?*",
        "*://*.google.rs/search?*",
        "*://*.google.ru/search?*",
        "*://*.google.rw/search?*",
        "*://*.google.sc/search?*",
        "*://*.google.se/search?*",
        "*://*.google.sh/search?*",
        "*://*.google.si/search?*",
        "*://*.google.sk/search?*",
        "*://*.google.sm/search?*",
        "*://*.google.sn/search?*",
        "*://*.google.so/search?*",
        "*://*.google.sr/search?*",
        "*://*.google.st/search?*",
        "*://*.google.td/search?*",
        "*://*.google.tg/search?*",
        "*://*.google.tl/search?*",
        "*://*.google.tm/search?*",
        "*://*.google.tn/search?*",
        "*://*.google.to/search?*",
        "*://*.google.tt/search?*",
        "*://*.google.vu/search?*",
        "*://*.google.ws/search?*"
      ],
      "detection": {
        "hostRegex": "^(w+\\.)?google\\.[a-z.]{2,6}$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://www.google.com/search?newwindow=1&sca_upv=1&source=hp&q={query}",
        "imageUrlTemplate": "https://www.google.com/search?newwindow=1&sca_upv=1&source=lnms&udm=2&sa=X&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "div.MjjYud div.Ww4FFb.vt6azd[data-hveid^=\"C\"][data-hveid$=\"AA\"]:not(:has(div[jscontroller=\"TvBckd\"]))"
      },
      "highlight": {
        "keywordSelectors": [
          ".aCOpRe em,.aCOpRe a em,.yXK7lf em,.yXK7lf a em,.st em,.st a em,.c2xzTb b,em.qkunPe"
        ],
        "classMap": {
          "b": "esa-hl",
          "em": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "div[aria-label='\\u5e7f\\u544a'],div[aria-label='Ads' i],#bottomads,#tvcap"
        ],
        "removeNodes": false,
        "note": "antiAdsFn L1217-1220 حرفيًا؛ CSS فقط (بلا حذف فيزيائي)"
      },
      "redirectRules": [
        {
          "kind": "xhr",
          "urlPattern": "/goto\\?url=",
          "extract": "responseRegex",
          "paramName": "",
          "responsePattern": null,
          "hoverOnly": true,
          "note": "فك عند التحويم فقط — debounce 50ms (L920-929)؛ المحدد من المصدر: a[href*='/goto?url='] (L1211)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "فك التوجيه عند التحويم فقط؛ @match بـ187 نمط TLD صريحًا (L50-236) — الاكتشاف بالـhostRegex يغطيها منطقيًا"
      }
    },
    {
      "id": "kaifa",
      "originalSiteTypeId": 10,
      "originalButtonName": "𝐃𝐞𝐯.𝐁𝐚𝐢𝐝𝐮",
      "originalHostName": "kaifa.baidu.com",
      "name": "Baidu Dev",
      "order": 10,
      "domains": [
        "kaifa.baidu.com"
      ],
      "matchPatterns": [
        "*://kaifa.baidu.com/searchPage*"
      ],
      "detection": {
        "hostRegex": "kaifa\\.baidu\\.com$",
        "resultPathPattern": "/searchPage"
      },
      "search": {
        "webUrlTemplate": "https://kaifa.baidu.com/searchPage?module=SEARCH&wd={query}",
        "imageUrlTemplate": null,
        "queryParam": "wd"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "wd"
      },
      "results": {
        "listSelector": "ul.ant-list-items>li.ant-list-item"
      },
      "highlight": {
        "keywordSelectors": [
          "mark"
        ],
        "classMap": {
          "mark": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#reward-entry"
        ],
        "removeNodes": true,
        "note": "antiAdsFn L1400 حرفيًا (سطر واحد)؛ isRemoveNodes: true"
      },
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "imageURL في المصدر module=SUG (اقتراحات) وليست بحث صور — imageUrlTemplate null وفق P01 §7 («نفسها»)"
      }
    },
    {
      "id": "baidu",
      "originalSiteTypeId": 1,
      "originalButtonName": "𝐁𝐚𝐢𝐝𝐮",
      "originalHostName": "www.baidu.com",
      "name": "Baidu",
      "order": 1,
      "domains": [
        "baidu.com"
      ],
      "matchPatterns": [
        "*://www.baidu.com/*",
        "*://ipv6.baidu.com/*",
        "*://image.baidu.com/search*"
      ],
      "detection": {
        "hostRegex": "\\.baidu\\.com$",
        "resultPathPattern": "/s"
      },
      "search": {
        "webUrlTemplate": "https://www.baidu.com/s?ie=utf-8&rqlang=cn&wd={query}",
        "imageUrlTemplate": "https://image.baidu.com/search/index?tn=baiduimage&ps=1&ie=utf-8&word={query}",
        "queryParam": "wd"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "wd"
      },
      "results": {
        "listSelector": "#content_left div.c-container:not([tpl=\"recommend_list\"]):not([tpl^=\"rel-\"])"
      },
      "highlight": {
        "keywordSelectors": [
          "#wrapper_wrapper em,.c-gap-top-small b"
        ],
        "classMap": {
          "b": "esa-hl",
          "em": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#s-hotsearch-wrapper,#s_wrap,#bottom_layer,.result-op[tpl='sp_hot_sale'],.result-op[tpl='b2b_prod'],.result-op.cr-content[tpl^='recommend_list_'],#content_left>div:not([class]):not([style]),div[data-placeid],[id$='_canvas'],div.result.c-container:not([class~='xpath-log']),.imgpage .imglist>li.newfcImgli,.ec_wise_ad,div[class^='result-op'][tpl='right_tabs'][data-click],div[class^='result-op'][tpl='right_links'][data-click],#searchTag,#content_left>div.c-container[tpl=\"recommend_list\"],#con-ar div:is([tpl='interactive'],[tpl=\"right_recommends_merge\"]),div.result-op.cr-content:has([id='ai-accompanies-container']),div.result-molecule[tpl=\"app/rs\"],.hint_right_top:has([tpl='app/hint-chat-entry']),.hint_right_middle:has([tpl='app/hint-head-top']),div.new-pmd:not(.result):has(.c-recommend)"
        ],
        "removeNodes": true,
        "note": "antiAdsFn L1192-1195 حرفيًا؛ isRemoveNodes: true"
      },
      "redirectRules": [
        {
          "kind": "xhr",
          "urlPattern": "//www\\.baidu\\.com/link\\?url=",
          "extract": "responseRegex",
          "paramName": "",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "المحدد من المصدر: a[href*='//www.baidu.com/link?url='] (L1187)؛ الحل بالأولوية finalUrl→responseURL→regex (L1072-1076)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "معامل بحث الصور word يختلف عن wd — الدمج بالقوالب قرار P06 §7.1؛ حجب الإعلانات عميق (حذف عقد)"
      }
    },
    {
      "id": "bing",
      "originalSiteTypeId": 3,
      "originalButtonName": "𝐁𝐢𝐧𝐠 ®",
      "originalHostName": "www.bing.com",
      "name": "Bing",
      "order": 3,
      "domains": [
        "bing.com"
      ],
      "matchPatterns": [
        "*://*.bing.com/*search?*",
        "*://*.bing.com/videos/riverview/relatedvideo?*"
      ],
      "detection": {
        "hostRegex": "\\.bing\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://www.bing.com/search?qs=n&form=QBRE&sp=-1&lq=0&pq=&sc=0-0&hta=off&q={query}",
        "imageUrlTemplate": "https://www.bing.com/images/search?qs=n&form=QBILPG&sp=-1&lq=0&sc=0-0&hta=off&first=1&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "#b_results li.b_algo:not(.b_algoBorder,.b_topborder),#b_results li.b_vidAns .mmlist>div[id],#b_results li.b_mop .b_slidebar>div.slide,#b_topw li.b_ans,aside ol#b_context li.b_algo,#b_results li.b_ans.b_top:has(#richdev_ans)"
      },
      "highlight": {
        "keywordSelectors": [
          "strong"
        ],
        "classMap": {
          "strong": "esa-hl"
        },
        "note": "الافتراضي وفق P01 §7؛ القوائم الشرطية الكاملة (EN/CN) في P06؛ hlstyle L1613 يلون بلون واحد من customColor (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "li.b_ans>div.wpt_bc_container,li.b_ans>#relatedSearchesLGWContainer,li.b_ans>.b_rs,#b_topw:has(li.b_ad),#b_pole,#b_content .b_underSearchbox,#b_header>div[id^=\"bnp.\"][data-vertical],#b_context li.b_ans .b_spa_adblock,.ad_sc,.b_adBottom,.b_adLastChild,.b_adPATitleBlock,.b_spa_adblock,.mapsTextAds,.pa_sb,.productAd,[id$=\"adsMvCarousel\"],a[href*=\"/aclick?ld=\"],div.pagereco_anim,#inline_rs,#ev_talkbox_wrapper,#b_content>main[aria-label]>#b_ims_bza_pole,.shop_page .br-poleoffcarousel,#b_content>div#pole>div[class=\"ra_car_block ra_pole\"]>div.ra_car_container,#pole>.productAd[data-ad-carousel],.b_adPATitleBlock+div,a.sb_meta[href^=\"http://advertise.bingads.microsoft.com\"],.promotion-panel-inner,.ins_exp.vsp,li[class=\"b_algo\"]:has(.b_attribution[data-partnertag] + p[class]),.b_ans:has([class^=\"xm_\"][class*=\"_ansCont\"]),.b_inline_ajax_rs,div[id^=\"bnp.nid\"][data-viewname=\"VerticalHeaderFlyout\"]"
        ],
        "removeNodes": false,
        "deepClean": {
          "kind": "markAndRemove",
          "selector": ":is(#b_results,#b_context,#b_topw)>li:not(.disappear)",
          "detectSelector": "div.b_caption>p[class]",
          "detectStyleCheck": "inline-block",
          "note": "siteAdblockHandlers.Bing — فحص computStyle(:before) display=inline-block وverticalAlign!=middle ثم disappear/إزالة (حرفي)"
        },
        "note": "antiAdsFn L1259-1262 حرفيًا + معالج متقدم"
      },
      "redirectRules": [
        {
          "kind": "local",
          "urlPattern": "\\.bing\\.com/ck/a\\?",
          "extract": "base64Param",
          "paramName": "u",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "u=a1… → Base64 بعد استبدال _ بـ/ و- بـ+ (L1043-1044 حرفيًا)؛ hybrid: advancedAnti يجرب الفك المحلي ثم XHR — التسلسل P06"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "التمييز شرطي: قائمة EN إذا ensearch=1 (URL أو كوكي ENSEARCH — L1297-1299) وإلا القائمة الصينية الطويلة — القوائم الكاملة P06؛ hybrid فك التوجيه"
      }
    },
    {
      "id": "duckduckgo",
      "originalSiteTypeId": 4,
      "originalButtonName": "𝐃𝐮𝐜𝐤𝐝𝐮𝐜𝐤𝐠𝐨",
      "originalHostName": "duckduckgo.com",
      "name": "DuckDuckGo",
      "order": 4,
      "domains": [
        "duckduckgo.com"
      ],
      "matchPatterns": [
        "*://duckduckgo.com/*"
      ],
      "detection": {
        "hostRegex": "duckduckgo\\.com$",
        "resultPathPattern": "/"
      },
      "search": {
        "webUrlTemplate": "https://duckduckgo.com/?k1=-1&kl=wt-wt&kd=-1&ko=1&kn=1&kp=-2&t=h_&ia=web&q={query}",
        "imageUrlTemplate": "https://duckduckgo.com/?k1=-1&kl=wt-wt&kd=-1&ko=s&kn=1&kp=-2&t=h_&iax=images&ia=images&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "ol.react-results--main>li[data-layout=\"organic\"],ol.react-results--main>li[data-layout=\"videos\"] div.module--carousel__item,ol.react-results--main>li:has(div[data-react-module-id=\"about\"])"
      },
      "highlight": {
        "keywordSelectors": [
          "strong, b"
        ],
        "classMap": {
          "b": "esa-hl",
          "strong": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          ".footer,.react-results--main>li[data-layout=\"related_searches\"]>div[class]"
        ],
        "removeNodes": true,
        "deepClean": {
          "kind": "closeClick",
          "selector": "button[data-testid=\"serp-popover-promo-close\"]:has(svg)",
          "note": "siteAdblockHandlers.Duckduckgo — نقر زر الإغلاق (حرفي)"
        },
        "note": "antiAdsFn L1281-1284 حرفيًا؛ إزالة + نقر إغلاق"
      },
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": true,
        "highlight": true,
        "cookies": true
      },
      "support": {
        "status": "active",
        "notes": "بلا فك توجيه (antiRedirectFn: null)؛ حجب الإعلانات بنقر إغلاق + CSS؛ كوكيز n=1 (P01 §7) موقوفة على ADR-09"
      }
    },
    {
      "id": "sogou",
      "originalSiteTypeId": 5,
      "originalButtonName": "𝐒𝐨𝐠𝐨𝐮",
      "originalHostName": "www.sogou.com",
      "name": "Sogou",
      "order": 5,
      "domains": [
        "sogou.com"
      ],
      "matchPatterns": [
        "*://*.sogou.com/*"
      ],
      "detection": {
        "hostRegex": "\\.sogou\\.com$",
        "resultPathPattern": "/web"
      },
      "search": {
        "webUrlTemplate": "https://www.sogou.com/web?query={query}",
        "imageUrlTemplate": "https://pic.sogou.com/pics?query={query}",
        "queryParam": "query"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "query"
      },
      "results": {
        "listSelector": "div.results div.vrwrap,div.results div.rb"
      },
      "highlight": {
        "keywordSelectors": [
          "#wrapper em"
        ],
        "classMap": {
          "em": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#biz_tip_box_tuiguang_float,.pz_pc_new_container,.share-wrap,.sponsored,.tgad-box,[class~=\"ext_query\"][id*=\"sq_ext_\"],div.top-better-hintBox,#right>div.rvr-model:not([tpl]),.results .reactResult,.results div.vrwrap.middle-better-hintBox,#right>.reactResult,#searchBtn2[value=\"\\u5168\\u7f51\\u641c\\u7d22\"],div.result_list.click-better-sugg"
        ],
        "removeNodes": true,
        "note": "antiAdsFn L1301-1304 حرفيًا؛ isRemoveNodes: true"
      },
      "redirectRules": [
        {
          "kind": "local",
          "urlPattern": "",
          "extract": "datasetAttr",
          "paramName": "url",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "div.r-sech[style=\"display:none\"] → dataset.url داخل .vrwrap (L1047-1048 حرفيًا)؛ نمط فارغ = كل روابط النتائج"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "حجب الإعلانات عميق (حذف عقد)"
      }
    },
    {
      "id": "qwant",
      "originalSiteTypeId": 6,
      "originalButtonName": "𝐐𝐰𝐚𝐧𝐭",
      "originalHostName": "www.qwant.com",
      "name": "Qwant",
      "order": 6,
      "domains": [
        "qwant.com"
      ],
      "matchPatterns": [
        "*://www.qwant.com/?*"
      ],
      "detection": {
        "hostRegex": "www\\.qwant\\.com$",
        "resultPathPattern": "/"
      },
      "search": {
        "webUrlTemplate": "https://www.qwant.com/?locale=en_AU&t=web&b=1&q={query}",
        "imageUrlTemplate": "https://www.qwant.com/?locale=en_AU&t=images&b=1&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "div[data-testid=\"containerWeb\"] div[data-testid=\"sectionWeb\"]>div>div,.is-sidebar>div>div div[style=\"display: block;\"]"
      },
      "highlight": {
        "keywordSelectors": [
          "mark"
        ],
        "classMap": {
          "mark": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "div[data-testid=\"containerWeb\"] section div[style=\"display: block;\"]:has([data-testid=\"aserpok\"]),.is-sidebar>div>div:has([data-testid=\"aserpok\"]),[data-testid=\"containerWeb\"] section>div>div:last-child"
        ],
        "removeNodes": false,
        "deepClean": {
          "kind": "closeClick",
          "selector": "button[class][aria-label=\"close\"]:has(svg)",
          "note": "siteAdblockHandlers.Qwant — نقر زر الإغلاق (حرفي)"
        },
        "note": "antiAdsFn L1320-1323 حرفيًا + نقر إغلاق"
      },
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "حجب الإعلانات بنقر إغلاق + CSS"
      }
    },
    {
      "id": "yandex",
      "originalSiteTypeId": 7,
      "originalButtonName": "𝐘𝐚𝐧𝐝𝐞𝐱",
      "originalHostName": "yandex.com",
      "name": "Yandex",
      "order": 7,
      "domains": [
        "yandex.com",
        "yandex.ru",
        "ya.ru"
      ],
      "matchPatterns": [
        "*://www.yandex.com/*search*",
        "*://www.yandex.ru/*search*",
        "*://www.ya.ru/*search*",
        "*://yandex.com/*search*",
        "*://yandex.ru/*search*",
        "*://ya.ru/*search*"
      ],
      "detection": {
        "hostRegex": "(^www\\.)?(?:yandex\\.(com|ru)$|ya\\.ru$)",
        "resultPathPattern": "/search/"
      },
      "search": {
        "webUrlTemplate": "https://yandex.com/search/?text={query}",
        "imageUrlTemplate": "https://yandex.com/images/search?from=tabbar&family=no&text={query}",
        "queryParam": "text"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "text"
      },
      "results": {
        "listSelector": "#search-result>li[data-fast]"
      },
      "highlight": {
        "keywordSelectors": [
          ".OrganicTitleContentSpan b,.OrganicTextContentSpan b"
        ],
        "classMap": {
          "b": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#distr-pcode-container>div,div.HeaderDesktopActions-Distribution.HeaderDesktopActions-Item,div[tabindex][class*='location_right-bottom'],span.distr-nav,div.market-cart,.SerpListFeature :is(.DirectInlineContainer,.Skeleton_type_ad_search),div[id*='-cross-page-']"
        ],
        "removeNodes": true,
        "deepClean": {
          "kind": "markAndRemove",
          "selector": "li[data-fast][class]",
          "detectSelector": ".OrganicHost-Content .OrganicHost-Description>div>span[class$='-Text'],[class*='Organic_with']>[class*='Organic']>span[class$='-Text']",
          "textPattern": "^(?:ad|[РекламPeknam]{7})$",
          "note": "siteAdblockHandlers.Yandex — مطابقة نص Реклама/ad ثم disappear/إزالة (حرفي)؛ يسبقها نقر زر DistributionPopup (نفس المعالج)"
        },
        "note": "antiAdsFn L1340-1343 حرفيًا + معالج متقدم"
      },
      "redirectRules": [
        {
          "kind": "xhr",
          "urlPattern": "",
          "extract": "responseRegex",
          "paramName": "",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "الطلب على الرابط نفسه — الأولوية finalUrl→responseURL→regex (L1072-1076)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "⚠️ افتراض موثق: المصدر يبني المضيف ديناميكيًا من لغة الواجهة (ru→yandex.ru وإلا yandex.com — L1518)؛ الافتراضي هنا yandex.com والحل الديناميكي P06؛ حجب عميق بنص Рекламا"
      }
    },
    {
      "id": "so360",
      "originalSiteTypeId": 8,
      "originalButtonName": "𝟑𝟔𝟎𝐬𝐨",
      "originalHostName": "www.so.com",
      "name": "360 Search",
      "order": 8,
      "domains": [
        "so.com"
      ],
      "matchPatterns": [
        "*://www.so.com/s*",
        "*://image.so.com/*"
      ],
      "detection": {
        "hostRegex": "\\.so\\.com$",
        "resultPathPattern": "/s"
      },
      "search": {
        "webUrlTemplate": "https://www.so.com/s?ie=utf-8&q={query}",
        "imageUrlTemplate": "https://image.so.com/i?q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "ul.result>li.res-list"
      },
      "highlight": {
        "keywordSelectors": [
          "em,#mohe-newdict_dict .mh-exsentence b"
        ],
        "classMap": {
          "b": "esa-hl",
          "em": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#so_bd-ad,#e_idea_pp,#righttop_box,[id^='mohe-360pic_ext--'],.res-mediav,.map_business_con,.lianmeng-ad,.res-mediav-right,.atom-adv,.e-buss,.spread,ul[data-so-biz-monitor-so-display],.related_query li.cm,ul>div.inline-recommend,div#so_top,div#so-activity-entry,div.mh-relate-text,.section li[data-id^=\"related_query_init_\"],#mohe-know_side_nlp,#rs-top>dd.rs-top"
        ],
        "removeNodes": true,
        "deepClean": {
          "kind": "markAndRemove",
          "selector": "ul.section>li,ul.result>li",
          "detectSelector": "span[class='txt']>s",
          "textPattern": "\\u5e7f\\u544a",
          "fallbackDetectSelector": "div.res-recommend-tag",
          "note": "siteAdblockHandlers.So360 — نص 广告 في span.txt>s أو وسم res-recommend-tag (حرفي)"
        },
        "note": "antiAdsFn L1363-1366 حرفيًا + معالج متقدم"
      },
      "redirectRules": [
        {
          "kind": "local",
          "urlPattern": "",
          "extract": "datasetAttr",
          "paramName": "mdurl",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "node.dataset.mdurl (L1094)؛ نمط فارغ = كل روابط النتائج"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "حجب عميق بنص 广告 + حذف"
      }
    },
    {
      "id": "toutiao",
      "originalSiteTypeId": 9,
      "originalButtonName": "𝐓𝐨𝐮𝐭𝐢𝐚𝐨",
      "originalHostName": "so.toutiao.com",
      "name": "Toutiao",
      "order": 9,
      "domains": [
        "so.toutiao.com"
      ],
      "matchPatterns": [
        "*://so.toutiao.com/search*"
      ],
      "detection": {
        "hostRegex": "so\\.toutiao\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://so.toutiao.com/search?dvpf=pc&keyword={query}",
        "imageUrlTemplate": "https://so.toutiao.com/search?dvpf=pc&pd=atlas&from=gallery&keyword={query}",
        "queryParam": "keyword"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "keyword"
      },
      "results": {
        "listSelector": "div.s-result-list:not(.pd-video)>div.result-content[data-i]"
      },
      "highlight": {
        "keywordSelectors": [
          "em"
        ],
        "classMap": {
          "em": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": null,
      "redirectRules": [
        {
          "kind": "local",
          "urlPattern": "/search/jump\\?url=",
          "extract": "decodeUriLoop",
          "paramName": "url",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "حلقة decodeURIComponent حتى اختفاء /search/jump?url= (L1051-1053 حرفيًا)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": false,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "بلا حجب إعلانات (antiAdsFn: null)"
      }
    },
    {
      "id": "ecosia",
      "originalSiteTypeId": 11,
      "originalButtonName": "𝐄𝐜𝐨𝐬𝐢𝐚",
      "originalHostName": "www.ecosia.org",
      "name": "Ecosia",
      "order": 11,
      "domains": [
        "ecosia.org"
      ],
      "matchPatterns": [
        "*://www.ecosia.org/*"
      ],
      "detection": {
        "hostRegex": "www\\.ecosia\\.org$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://www.ecosia.org/search?method=index&q={query}",
        "imageUrlTemplate": "https://www.ecosia.org/images?q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": ".mainline__content>div>div.mainline__result-wrapper,aside>article[position=\"sidebar\"]"
      },
      "highlight": null,
      "adFilter": {
        "cssRules": [
          "div[data-test-id=\"sidebar-onboarding\"][href],div.main-header__install-cta,div.main-footer-visual__cards,div.personal-counter__tooltip,div.cookie-wrapper,div.mainline__footer>a[data-test-id='chat-entry'],[data-test-id=\"mainline-result-ad\"],div.related-queries__bottom[data-test-id=\"web-related-queries\"]"
        ],
        "removeNodes": false,
        "deepClean": {
          "kind": "closeClick",
          "selector": ".campaign-counter--banner button[data-test-id=\"banner-close\"],.onboarding-card--visible button[data-test-id=\"sidebar-card-dismiss\"]",
          "note": "siteAdblockHandlers.Ecosia — نقر أزرار الإغلاق (حرفي)"
        },
        "note": "antiAdsFn L1417-1420 حرفيًا + نقر إغلاق"
      },
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": true,
        "highlight": true,
        "cookies": true
      },
      "support": {
        "status": "active",
        "notes": "بلا تمييز (keywords: null)؛ كوكيز ECFG موقوفة على ADR-09"
      }
    },
    {
      "id": "yahoo",
      "originalSiteTypeId": 12,
      "originalButtonName": "𝐘𝐚𝐡𝐨𝐨",
      "originalHostName": "search.yahoo.com",
      "name": "Yahoo",
      "order": 12,
      "domains": [
        "search.yahoo.com"
      ],
      "matchPatterns": [
        "*://*.search.yahoo.com/search*"
      ],
      "detection": {
        "hostRegex": "search\\.yahoo\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://search.yahoo.com/search?p={query}",
        "imageUrlTemplate": "https://images.search.yahoo.com/search/images?p={query}",
        "queryParam": "p"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "p"
      },
      "results": {
        "listSelector": "#web>ol>li"
      },
      "highlight": {
        "keywordSelectors": [
          "strong"
        ],
        "classMap": {
          "strong": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "#main ol.searchCenterBottomAds,#main ol.searchCenterTopAds"
        ],
        "removeNodes": false,
        "note": "antiAdsFn L1439-1442 حرفيًا؛ CSS فقط"
      },
      "redirectRules": [
        {
          "kind": "local",
          "urlPattern": "(?:/RU=|&rurl=|&imgurl=)",
          "extract": "decodeUriLoop",
          "paramName": "RU",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "regex المصدر: /(\\/RU|&rurl|&imgurl)=([^/&]+)(\\/|&)/ ثم decodeURIComponent (L1055 حرفيًا) — البديلان rurl/imgurl بنفس الآلية"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "فك محلي بـregex على /RU= (وأخواتها rurl/imgurl)"
      }
    },
    {
      "id": "info",
      "originalSiteTypeId": 13,
      "originalButtonName": "𝐈𝐧𝐟𝐨 ®",
      "originalHostName": "www.info.com",
      "name": "Info.com",
      "order": 13,
      "domains": [
        "info.com"
      ],
      "matchPatterns": [
        "*://www.info.com/serp?*"
      ],
      "detection": {
        "hostRegex": "www\\.info\\.com$",
        "resultPathPattern": "/serp"
      },
      "search": {
        "webUrlTemplate": "https://www.info.com/serp?q={query}",
        "imageUrlTemplate": "https://www.info.com/serp?qc=images&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": ".web-google>div.web-google__result"
      },
      "highlight": null,
      "adFilter": null,
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": false,
        "highlight": false,
        "cookies": false
      },
      "support": {
        "status": "degraded",
        "notes": "محدود القدرات في الأصل نفسه: بلا حجب إعلانات (antiAdsFn: null) وبلا تمييز (keywords فارغ)"
      }
    },
    {
      "id": "startpage",
      "originalSiteTypeId": 14,
      "originalButtonName": "𝐒𝐭𝐚𝐫𝐭𝐩𝐚𝐠𝐞",
      "originalHostName": "www.startpage.com",
      "name": "Startpage",
      "order": 14,
      "domains": [
        "startpage.com"
      ],
      "matchPatterns": [
        "*://www.startpage.com/*"
      ],
      "detection": {
        "hostRegex": "startpage\\.com$",
        "resultPathPattern": "/sp/search"
      },
      "search": {
        "webUrlTemplate": "https://www.startpage.com/sp/search?t=device&segment=startpage.chrome&cat=web&query={query}",
        "imageUrlTemplate": "https://www.startpage.com/sp/search?t=device&segment=startpage.chrome&cat=images&query={query}",
        "queryParam": "query"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "query"
      },
      "results": {
        "listSelector": "#main>.w-gl>div.result,.wiki-container>div[role=\"region\"]"
      },
      "highlight": {
        "keywordSelectors": [
          ".result b"
        ],
        "classMap": {
          "b": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          "section.a-gl-tp,div.widget-install-legacy,div.mainline-results>div.block-display,.Firefox-promo"
        ],
        "removeNodes": false,
        "note": "antiAdsFn L1475-1478 حرفيًا؛ CSS فقط"
      },
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": true,
        "highlight": true,
        "cookies": true
      },
      "support": {
        "status": "active",
        "notes": "⚠️ افتراض موثق: مقطع segment=startpage.${brand.toLowerCase()} ديناميكي من كشف متصفح الأصل — الافتراضي هنا startpage.chrome والضبط النهائي P06؛ كوكيز preferences موقوفة على ADR-09"
      }
    },
    {
      "id": "brave",
      "originalSiteTypeId": 15,
      "originalButtonName": "𝐁𝐫𝐚𝐯𝐞",
      "originalHostName": "search.brave.com",
      "name": "Brave",
      "order": 15,
      "domains": [
        "search.brave.com"
      ],
      "matchPatterns": [
        "*://search.brave.com/*"
      ],
      "detection": {
        "hostRegex": "search\\.brave\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://search.brave.com/search?source=web&q={query}",
        "imageUrlTemplate": "https://search.brave.com/images?source=web&spellcheck=0&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "#results>div.snippet[data-type],#results>.standalone>.video-item"
      },
      "highlight": {
        "keywordSelectors": [
          ".snippet-content strong"
        ],
        "classMap": {
          "strong": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": null,
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": false,
        "highlight": true,
        "cookies": true
      },
      "support": {
        "status": "active",
        "notes": "بلا حجب إعلانات (antiAdsFn: null)؛ كوكيز olnt موقوفة على ADR-09"
      }
    },
    {
      "id": "mojeek",
      "originalSiteTypeId": 16,
      "originalButtonName": "𝐌𝐨𝐣𝐞𝐞𝐤",
      "originalHostName": "www.mojeek.com",
      "name": "Mojeek",
      "order": 16,
      "domains": [
        "mojeek.com"
      ],
      "matchPatterns": [
        "*://www.mojeek.com/search*"
      ],
      "detection": {
        "hostRegex": "www\\.mojeek\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://www.mojeek.com/search?q={query}",
        "imageUrlTemplate": "https://www.mojeek.com/search?fmt=images&imgpr=pixabay&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": ".results>ul.results-standard>li"
      },
      "highlight": {
        "keywordSelectors": [
          "b, strong"
        ],
        "classMap": {
          "b": "esa-hl",
          "strong": "esa-hl"
        },
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": {
        "cssRules": [
          ".sf1>form>button~a"
        ],
        "removeNodes": false,
        "note": "antiAdsFn L1511 حرفيًا (سطر واحد)؛ CSS فقط"
      },
      "redirectRules": [
        {
          "kind": "xhr",
          "urlPattern": "",
          "extract": "responseRegex",
          "paramName": "",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "الطلب على الرابط نفسه — الأولوية finalUrl→responseURL→regex (L1072-1076)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": true,
        "highlight": true,
        "cookies": false
      },
      "support": {
        "status": "active",
        "notes": "فك توجيه XHR"
      }
    },
    {
      "id": "searxng",
      "originalSiteTypeId": 17,
      "originalButtonName": "𝐒𝐞𝐚𝐫𝐗𝐍𝐆",
      "originalHostName": "searx.space",
      "name": "SearXNG",
      "order": 17,
      "domains": [
        "au.priv.au"
      ],
      "matchPatterns": [
        "*://au.priv.au/search*"
      ],
      "detection": {
        "hostRegex": "priv\\.au$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://au.priv.au/search?category_general=1&language=all&time_range=&safesearch=0&theme=simple&q={query}",
        "imageUrlTemplate": "https://au.priv.au/search?categories=images&language=all&time_range=&safesearch=0&theme=simple&q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "div#urls article.result"
      },
      "highlight": {
        "keywordSelectors": [
          ".highlight"
        ],
        "classMap": {},
        "note": "hlstyle L1613: تلوين كل محددات keywords بلون واحد من customColor — الوسوم مستخرجة ميكانيكيًا من المحددات، الألوان في Settings (design-system §2.2)"
      },
      "adFilter": null,
      "redirectRules": [],
      "capabilitiesFromSource": {
        "redirect": false,
        "adFilter": false,
        "highlight": true,
        "cookies": true
      },
      "support": {
        "status": "active",
        "notes": "مقيد بمثيل au.priv.au حصرًا (engineMap priv\\.au$ — L1573) — رفع القيد Feature Enhancement موثق؛ siteHostName الأصلي searx.space مضيف ترويجي للقائمة لا مضيف تشغيل؛ كوكيز method/theme موقوفة على ADR-09"
      }
    },
    {
      "id": "kagi",
      "originalSiteTypeId": 18,
      "originalButtonName": "𝐊𝐚𝐠𝐢 ®",
      "originalHostName": "kagi.com",
      "name": "Kagi",
      "order": 18,
      "domains": [
        "kagi.com"
      ],
      "matchPatterns": [
        "*://kagi.com/*?*"
      ],
      "detection": {
        "hostRegex": "kagi\\.com$",
        "resultPathPattern": "/search"
      },
      "search": {
        "webUrlTemplate": "https://kagi.com/search?q={query}",
        "imageUrlTemplate": "https://kagi.com/images?q={query}",
        "queryParam": "q"
      },
      "input": {
        "selector": "GENERIC_INPUT_SELECTOR",
        "urlParam": "q"
      },
      "results": {
        "listSelector": "._0_main-search-results div._ext_ub_r"
      },
      "highlight": null,
      "adFilter": null,
      "redirectRules": [
        {
          "kind": "xhr",
          "urlPattern": "",
          "extract": "responseRegex",
          "paramName": "",
          "responsePattern": null,
          "hoverOnly": false,
          "note": "الطلب على الرابط نفسه — الأولوية finalUrl→responseURL→regex (L1072-1076)"
        }
      ],
      "capabilitiesFromSource": {
        "redirect": true,
        "adFilter": false,
        "highlight": false,
        "cookies": false
      },
      "support": {
        "status": "degraded",
        "notes": "محدود القدرات في الأصل: بلا حجب إعلانات وبلا تمييز (keywords فارغ)؛ فك التوجيه XHR"
      }
    }
  ]
} as const;
