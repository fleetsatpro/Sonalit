const INBOXES = {
  ops: { id: "0b355556-6a7b-4ddf-b47f-9885812bdaa8", email: "ops@sonalit.com", name: "Operations" },
  support: { id: "d0df7956-f053-4d57-a31c-e233efcd3aa6", email: "support@sonalit.com", name: "Support" }
};

const ACCESS_TEAM = "griffinonyari.cloudflareaccess.com";
const ACCESS_AUD = "446f08fa84a12d64e3872ab5c2c567f561e961f6fd753e0c3ba15b48dd035517";
const ACCESS_EMAIL = "griffinonyari@gmail.com";
const APP_ORIGIN = "https://sonalit-mail-staging.griffinonyari.workers.dev";

const BRAND_MARK = "data:image/webp;base64,UklGRn4RAABXRUJQVlA4IHIRAAAQVgCdASrwANkAPqFInkumJCKhplPsMMAUCWNu3V6DKL57ftZqTsLmTnG/pX2AP096U37Z+oD9vfWR9Gn+V9Qb/JdQt6AHlx/uV8JP7eekZqmnmP+59vX/D8VfP1xp5JETv5b8xfPPwd+P+hD/Sf9H6ScPBwX7hfaf+V6vMzj6+1APPjvTPO/YD/S3oefWHoY+o/YX/Xr/meur7UfSCMQg36FFOH3Mb9LH4Z2oZNAv7S4/gfSvGLq+AjhZl+irYrfbPXrMwswDo7//tQHMV1gdX1vhn8I19SZw7QF0KZ3Bv1Mq7GZo0fk0vLTpqWi2jv3KLhk4ldH9Ug04esemELuxAGP/+liS1n+f+n/tfOOGPCRvBoP3+QSB97QCGvw5iHJoUwMp+z9Gpuh8EJtkmjE8KVJWpV+rWERJQTMS7O6WMgQPcsDPKNZPSAKeFSaTyOKJ1bo5/2DFcz/a2nCTSpDImSZtp0xxWxTS1gggktxEf40qi5pawQ3Fr707aGB9IMDiR0X5wUSM3fqnRrxQNVeV34+jbSMNmApCsBkmqVDGa8EOt8p5lhH9uZPqDpaRJBtzBQfVqpuO3V1IJt6P/WHi+6H1Bre/mvbPJafZ5dY9PPbmFWKdAOwtm6lO2vCHWhARXMB49i5uLXNfkLV4DTTOgMpAJ+p5kGNQAEvEfY2c/l06PCuRGzAUdFrefjwjj26FhNRsZTAhUdl09h91OPDcKLfYwzRFGA9wHcKzzudBSX6oRPXNujacIKCyoXwe6NPxNyzV0IXzNpqaqDpjQj/sIipdsUPe/4XsvvtLjg5N3CziKUixb4SO7UWnqHgC4MpLycjHeeuBtSBcd9zAOFpReDNyFf+IXnkooWh3RPzwyJp9qpafbs0joMef/rInNhksr/5RBrSwF3rcHjKAkRzh+jfFIzlB8PpAAP7l0QVEkh6DU0iLkgcjAuY9lfiHDuv4bWKkrb2JYvE8mi5v4HyO3T/98QXEW59qgf2WzOAqjxJDpihYNZ5ilWyNmbXZ1NgHehgJIRwXShBLn68trHX45mvNif7IUBODCIhj8rCpCIZN/ZzinMPREm5mE2JYzR8xzFYzxW3+hOMLy/0oBWwwxxWpZ8iOsDhJWO78xrZNupgoapbhqi0UW/DUv1sQMuLh/5AkejGr138mWoaIcsZMpqplqZPlMDTKGfJS9UcWk/OwYOf0o+f145n1fKDfm4o3v72+SMUvxnhIEIdAAaG72b5UhI1663q5N+nK61DuqQJPNeQiE6uUXpxf7UF1OH3huFXaraF4qnvrLb77U2F5Ao+EQX1k73vI2wfBHaEdI5BTlkOmeQQ7kXeh3QTRkdCrNKTAejXFy9nhJ9NxWAqVlGwgkT7BpSOX7yUuKlnAzAgejZcEAvsBGI8MtwkvXCW4lqC5RLckmHQT1jB8by9Lmba0wsjvTPif7oYQrzbPttPjyzBz+dRbWstHHC1cNManz/wjlgk84X37PjAMv/mb4Jf7538Z/vfTFZDWfr9b+cBqnyGou29MxK7w8whLa1EJHYY8zqyLcc11ufrcYrvWhVE47Ef2DoKyki5/KRTZuY5j3tSejOAelNgJpfHZmEWL5bJxr84ho1NHg77mBmbcgHjconcFGB6VGXoXJKmizZAXLO8BPXYCr2IPErvnN3Wys7YQiUemDWma4cICOtYegVZFpy5uSY71DAPLIKgc4a8ahqeJ8ikeF8GXzMD4FTZFTrN6ttnIZcQ9qbdYk5a+0xv59u0uKdimaSD/2ATPv7/QQPDTyReyBy0phFzCMddVG/qnrO92gjA+EOkVieWt3WffH2nz2/kFuXL4hPB48iD3xJjhNai9bxXY9axCeLvbtbULgtX+mR+tyV8GFx03IAhydoiIQUOjjbKLH192Ggd6kvpsmO77c0G8zQsFaMdGPq9sxBLJSAomOEBv2LOFm+otfJh+nF9cpSljQMS997rR/LzVde5MuIdS44Q1RCjC6cb8hQvduAudqdT9pyz/II9SkULbL2hIPPice05SIZW2vDO+jnd7uDxsxmmJWLspihS7QIT6kArqB7Dz+/oOd2P6D7iJofcvmO6ClMH1Oy0LZsx1Qg1o6jMyggTI/yh3GHcBGTK4/2SYqB5rPBcY/+po4tZEc38IGwa63EDSlBI2sEmUEaxwXvmIxAYLm5ECB5RmABPhGrZr95VnDtSInuWYASm3xtVhV1U7EESgYvaGCqrfrtmgZTnPUoPu7zNW5VXdi9wa2rMRbzaCD1xpU/08GdbFdN9NibsPE0ItuExwMnTqdn+5UlipNvr0eWT/nH5U6b5EqjOA9sHcZngUXw7OOF/FcwRQIAa2AXcish5zNFQd6wz10770kKgSo36NHFN1sY8UfW69TwG7dkJ81OKzbkYG+cUoUZWwrxb7d0wrr4rbPrCpsjw+roCEO1zmYhUPpdXjr1UiSJDfHoxcZWyuJZOgHoALZwCzDIgHBU2n18Rie57slRlg/lwcaJqpEfpiPKhI8Xp+lboHDwqGqYwRYo2n2LwVAFjLUEYBdyCBj41FsmDP1WwLcFi0u8+gmDs71yON6g7oULlLzVyvpSAVVP//IMyp95BpY/f+zRy5F/UHGW8qMTuPDRhAmnhEqVGJ6vHoz2Pw4YMdJeV/Xdnvg/pm5G8zFXvvwZ1a1+QUjgj0PzrfWKD27cqFPwQALaNaz5BvYUC356wbSr9+a8Z5/7In/zM97yelA57BSfFD1/rexvS5vSou1rGBohutHSigDwZFueAfYSfZ+nMrYnF7NnUOlNoEwUfFkjZfXodOfJqGg4FBnWC3BrobInrLfVr2xrf4rf2vOvytxM2pRB+Bb+bFRMKiMYQDA0EuwVd5pf7DBc9Fhev5Dke3JA//6RzS6e2yqFTB8A8S2kPeM8mng+P0J6rfOqx70eEvLvFBX9bf9ZGZRhuE/CHuDatzXU6pk5/5zJgdyDi7m2f4g5dwhMbgv8YnjwwT7XYKG+s0WNtE/sL3Snv/wRSLc97l7Wm8bUhs8J6YL/HJs8oiRlzcUs6iddlgSew5O3uODYieIrnUvA/gDueTc0lN8T3CbJmVV/9caPnVfqzoko33Lw2eCvkNKyHbWJnrG3MeY5BYWYNprJbYDn1VVEzri2EudJK8/7B5oYOk6carycKlCbUtFfi/jOy/RXbUY7/qr1x0RvoqqLyjGw5cu0ZSE+3JF4I79xDJMGrTxIi2HaIxTWfYtsKiBZrOUQeE9lLfWHypiCU03xt1SmTuB4v3XVGpe+/jQ/mt0E1m/KXBPu4qLaprQwHhxlRoUFqn4t+N15r++utXi+7P/gtba011e6o7Qhml9Qv2sF3Lg/TDvCl/SXYJ9LwNlTDT86sOGY7pl5fYqIUZVwZ1He/5YH1OIRxy/g6ejVoAuKuuBRArxVP7XPPQdb43W6Z9gh+LpmGTxsA1aJlwEaxPr+9gMe4S1ArlVxVwzvJvjKxSOpj6krVFP6SpaSWS6lyLu4DQplv2Ymx16O10li9b6tAzyEMDQLpHWoVzAbtPaA5jGLGBp/M6Pw1bC46rg9i7+RbqKogYZPPaiEy1MdZbme3/a9j0XCY0gUbUdPl/1FmJ3ALPl1aIHse/0T85dvr7jmSDa2vs+AdeQV7ljw02U5sXshJ3FXeenWp6A465O88TpcMV35StTe07i+zkiG8gpg9GCZ5Db9tmrZYDfldmXf+GL0CZs6oswJb+RrHNYxDTtAdSJ1HtWsLVTztk/QFQzeZNObT4u5ExzAKtA/hvbVbJJMsOn4TdluBFOzrUOh7OXlN/cA6G9qnRfJ5Klv1e6L0Hgp9E/M2k+p6Hee2eCaEy/vR8V0tgJibCq8/CTxvx5ANJ+fYuEERVgOoY3mj90yIlMsfqgtHpxkkAtosUEITSsgxJpzHNOoHa5clE0PJEsZp3Zxv70r4bXiI3/kNRVGdPAF830uoQEfxPsqBD81sFLUQxmqTBap+hAe8GtUSA4F/YTUeNQOo4M5hSi5COshr4Qm0S+HF0/1OI0vDRXCdNbyxIZpcpOQLACqV729syVAhpu5lD4bIhXMZuWMPnSM0ngp7aNgvHsPWOeyLLwQaNAVoaX3kOSHP6RoDaF8qm4b/tZTB7lB5HP56Wlfi2J+reC/PHVLpXW7J4/voMCUvCQtYLY0/DPP2T22CrBQJR+93Jcf8s4QGJewe/9o/d3Yndi8ZOqrcAxJodvR74g0jjHhyV98SbDm1ZsETbXOh2ZYA5RWik+bMvVpR46947r7z0b+uDzgAEzkDFSyFdYLU9n3rYN93mupAJ/mqiqdEjAhBRVpVcELQqBXaAC0xNbHM4i3kHkFpdXrQPk+025VHyOIr3j6H5lU2csUMhEzSCaH08x16A32M0o8SmVk7cGB5quAHDy9ydFvLVtyGe9ybl11q7sIG1YeIFFhXfAhTcl6o6TMmXJhlGMzQZhIO8EaYTRgdNoqM9ziuPGUzm3dYo97hiLA47DXT4z4chArCteasRJ9YXdIfXQHyMIql3BW4ICoNF4SGXWMhCdyHqk1FPjq7gEFE9QSa72Q89HwzBFEn7LfSxbXFGQudN7vAgHgkLWbIXfSmnz7CBzT3mKw7zBnLGzqIwTofX446cC1zJ6ZmGkf/qBvQN40zjXbrs1VcFieGzeFrdhHmLjQRDi6PTbXVxd3D9RrbDwicONZ034Tpj6dkcrfIL+aHJGCGCJMtDwS3gQkls1SUnl6HRkmrHX8QQRzB64n1Q+SmmI3wFRDkO8ctQuNhkpSN7o7PKwiJHrHW0LMFxzkLgux+jla1aIXDi3fZrZzeV3qhH+eXwB0fcE/SX9d0Odn/ndnaLv7TBvLX+en+aM5kalAhudIHcC4++raxwAD6GyPnieCs1g0Y4+6kCTr7nx34gQRsbpfrqoczwmqv1eiiDfynAV9FD2hu2gHCb5bxN08OTF1XE80uiP7oG8b2+IMLvUjHLdc1covBWGvvtTkR5fixg1Xx2x7OXZPOwHo6PDD0UGYwXXSr8wvvSNmEkF+3aZPg9IEawYyhqDaIsDUMAn8zN7Qsb6Kv9ggCObQDDSk0dvyfNa6FwMQfAd6DDk2dj7ohTkOiN505gKpPPn5EBBKa57qOTaaXtuA93ZXuJfbtgGQ3zinwchNkcGR5kVDCHMuQiZmx3cFJcUF4n5ifwYL4heL3e/2ZXIxSB6woRUYHdsUceLuMJylnO6NwArnwurGyuOdA1jKPH6fVQnJ4/yRjGEpPxTIWmR+XyVfFuNj3f7S+s1SWZd1M+G5ZY/3WveAulvdhQy9ad794NqEQa7AlAp6Y1OC9NXTLsrnnSiVRjpwvmcPNtau4T735j/0o/dTcxtxObm3iLndbMkkuODvkEPtJD5SCCz9GU4tvHADfbyu6nktCZjUHCEFM6p1DhR4FT3quDHPtQT6QeX8lePCFt3dSFKAx9EhnHlaT8tdIU6PMIvGXoskcTPTMycY8TLg3XHztyRjyLffveukdRNbo6rQ6BpN9Hgeb5cHLm+jcPpdavlksO6+H0f/fhhwnAaTwtWmsx9HQxG7ThpOH+re49brCV/tK3nOW1iYNi4e0tSqz5eMyfaH8nr6FcGpf65Oe3UW5Ue0EEZwA3lEjlgjGdIZVDJyeFpL4MOonZkHHqCDt1QC03BVjGsCPbg/DQOuM/Au3uVmQmmCDM6DAj6yuiruLqDMyfb1vIHcgHM/VmS73Yg+CSYtLEdFXzRQW68pCVnsGtCabyrMgYhtGEYG6LXEBI1uTf4/LXzL8ftrx8g7xXBlxbMvNj/Hz8wf1BSM8A20AGurDiZdKSQywhhp9Cezx6PQOWroBSVMJsXNMLX5qlL1fVdo3fN0Zx0Hk2S7Q68OwMGieWC0bISlPkhrmXAHTEKMhCteG3efip4/SlPINgThrwFEJzBcnqdZgJO9AS8TofbETddPgAABw3qDiZ4PGx8e1AAAAAAA==";

const APP_JS = "\n(function(){\nconst API=\"/api\", $=id=>document.getElementById(id);\nconst state={inbox:\"ops\",folder:\"inbox\",filter:\"all\",threads:[],selected:null,selectedThreads:new Set(),detail:null,search:\"\",busy:false,loadingMore:false,hasMore:false,requestSeq:0,editingDraftId:null,forwardContext:null,draftHasAttachments:false,labels:[],activeLabel:null,bulkLabelMode:false,density:\"comfortable\",commandActiveIndex:0};\nconst inboxLabels={ops:\"Operations\",support:\"Support\"};\nconst folderLabels={inbox:\"Inbox\",sent:\"Sent\",drafts:\"Drafts\",archive:\"Archive\",spam:\"Spam\",trash:\"Trash\",starred:\"Starred\",flagged:\"Flagged\",snoozed:\"Snoozed\",pinned:\"Pinned\"};\nfunction escapeHtml(v){return String(v==null?\"\":v).replace(/[&<>\"']/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",\"\\\"\":\"&quot;\",\"'\":\"&#39;\"}[c]));}\nfunction shortDate(v){if(!v)return \"\";const d=new Date(v);if(isNaN(d))return \"\";const now=new Date();return d.toDateString()===now.toDateString()?d.toLocaleTimeString(\"en-GB\",{hour:\"2-digit\",minute:\"2-digit\"}):d.toLocaleDateString(\"en-GB\",{day:\"2-digit\",month:\"short\"});}\nfunction initials(v){const s=String(v||\"?\").replace(/<.*?>/g,\"\").trim();return s.slice(0,1).toUpperCase()||\"?\";}\nfunction address(v){const s=String(v||\"\");const m=s.match(/<([^>]+)>/);return m?m[1]:s;}\nfunction displayRecipient(v){const value=address(v).trim();return /@(?:[^@]+\\.)?resend\\.app$/i.test(value)?currentInbox():value;}\nfunction nameOf(v){return String(v||\"\").replace(/<.*?>/g,\"\").trim()||address(v);}\nfunction toast(v){$(\"toast\").textContent=v;$(\"toast\").style.display=\"block\";setTimeout(()=>$(\"toast\").style.display=\"none\",3500);}\nasync function api(path,opts){const r=await fetch(API+path,Object.assign({credentials:\"same-origin\",headers:{\"Content-Type\":\"application/json\"}},opts||{}));const type=(r.headers.get(\"content-type\")||\"\").toLowerCase();if(!type.includes(\"application/json\")){if(r.status===401||r.redirected)throw new Error(\"Your Cloudflare Access session expired or needs re-authentication. Reload this page and sign in again.\");throw new Error(\"Mailbox API returned a non-JSON response (HTTP \"+r.status+\"). Check the secure session and Worker API.\");}let d={};try{d=await r.json()}catch(e){throw new Error(\"Mailbox API returned invalid JSON.\");}if(!r.ok)throw new Error(d.error||d.message||(\"Request failed (\"+r.status+\")\"));return d;}\n\nconst NOTIFY_PREFS_KEY=\"sonalit-mail-notification-prefs-v1\";\nconst NOTIFY_SEEN_KEY=\"sonalit-mail-notification-seen-v1\";\nconst notificationState={prefs:{enabled:false,ops:true,support:true,sound:true},seen:new Set(),initialised:false,timer:null,polling:false,unread:0,native:null,lastId:0};\nconst notificationChannels={\n ops:{sound:\"sonalit-mail-ops-sound-v1\",silent:\"sonalit-mail-ops-silent-v1\",file:\"sonalit_ops\",label:\"Operations\"},\n support:{sound:\"sonalit-mail-support-sound-v1\",silent:\"sonalit-mail-support-silent-v1\",file:\"sonalit_support\",label:\"Support\"}\n};\nfunction readNotificationPrefs(){\n try{const saved=JSON.parse(localStorage.getItem(NOTIFY_PREFS_KEY)||\"{}\");notificationState.prefs=Object.assign(notificationState.prefs,saved);}\n catch(e){}\n}\nfunction saveNotificationPrefs(){\n try{localStorage.setItem(NOTIFY_PREFS_KEY,JSON.stringify(notificationState.prefs));}catch(e){}\n}\nfunction readNotificationSeen(){\n try{const saved=JSON.parse(localStorage.getItem(NOTIFY_SEEN_KEY)||\"[]\");if(Array.isArray(saved))notificationState.seen=new Set(saved.filter(x=>typeof x===\"string\").slice(-700));}\n catch(e){notificationState.seen=new Set();}\n}\nfunction saveNotificationSeen(){\n try{localStorage.setItem(NOTIFY_SEEN_KEY,JSON.stringify(Array.from(notificationState.seen).slice(-700)));}catch(e){}\n}\nfunction nativeNotificationCall(method,options){\n const cap=window.Capacitor;\n const headers=cap&&Array.isArray(cap.PluginHeaders)?cap.PluginHeaders:[];\n if(!cap||typeof cap.nativePromise!==\"function\"||typeof cap.getPlatform!==\"function\"||cap.getPlatform()!==\"android\"||!headers.some(h=>h&&h.name===\"LocalNotifications\"))return null;\n return cap.nativePromise(\"LocalNotifications\",method,options||{});\n}\nasync function prepareNativeNotificationChannels(){\n for(const key of [\"ops\",\"support\"]){\n  const channel=notificationChannels[key];\n  await nativeNotificationCall(\"createChannel\",{id:channel.sound,name:channel.label+\" · Sound\",description:\"Distinct Sonalit \"+channel.label+\" mailbox tone.\",sound:channel.file,importance:3,lights:true,lightColor:key===\"ops\"?\"#FF9A3D\":\"#8CCBFF\",vibration:true});\n  await nativeNotificationCall(\"createChannel\",{id:channel.silent,name:channel.label+\" · Silent\",description:\"Silent Sonalit \"+channel.label+\" mailbox alerts.\",importance:3,lights:true,lightColor:key===\"ops\"?\"#FF9A3D\":\"#8CCBFF\",vibration:false});\n }\n}\nasync function requestNotificationAccess(){\n const cap=window.Capacitor;\n if(cap&&typeof cap.getPlatform===\"function\"&&cap.getPlatform()===\"android\"){\n  const check=nativeNotificationCall(\"checkPermissions\",{});if(!check)throw new Error(\"This Android build does not include native notification support. Update Sonalit Mail to the latest build.\");\n  let permission=await check;\n  if(!permission||permission.display!==\"granted\")permission=await nativeNotificationCall(\"requestPermissions\",{});\n  if(!permission||permission.display!==\"granted\")throw new Error(\"Android notification permission was not granted. Enable notifications in Android Settings.\");\n  await prepareNativeNotificationChannels();\n  notificationState.native=true;\n  return;\n }\n if(!(\"Notification\" in window))throw new Error(\"This browser does not support notifications.\");\n let permission=Notification.permission;\n if(permission!==\"granted\")permission=await Notification.requestPermission();\n if(permission!==\"granted\")throw new Error(\"Browser notification permission was not granted.\");\n notificationState.native=false;\n}\nfunction nextNotificationId(){\n const candidate=Math.max(1,Date.now()%2147483647);\n notificationState.lastId=candidate<=notificationState.lastId?(notificationState.lastId%2147483646)+1:candidate;\n return notificationState.lastId;\n}\nfunction setNotificationBadge(total){\n notificationState.unread=total;\n const badge=$(\"notification-unread\");\n if(!badge)return;\n badge.textContent=total>99?\"99+\":String(total||\"\");\n badge.style.display=total>0?\"grid\":\"none\";\n}\nfunction updateNotificationSettingsUI(){\n if($(\"notify-enabled\"))$(\"notify-enabled\").checked=!!notificationState.prefs.enabled;\n if($(\"notify-ops\"))$(\"notify-ops\").checked=!!notificationState.prefs.ops;\n if($(\"notify-support\"))$(\"notify-support\").checked=!!notificationState.prefs.support;\n if($(\"notify-sounds\"))$(\"notify-sounds\").checked=!!notificationState.prefs.sound;\n const status=$(\"notification-status\");\n if(status)status.textContent=notificationState.prefs.enabled?(notificationState.native?\"Android notifications are on · separate inbox sounds\":\"Browser notifications are on · keep the app open\"):\"Notifications are off\";\n}\nfunction openNotificationSettings(){\n updateNotificationSettingsUI();\n $(\"notification-modal\").classList.add(\"open\");\n}\nfunction closeNotificationSettings(){\n $(\"notification-modal\").classList.remove(\"open\");\n}\nasync function enableMailNotifications(){\n await requestNotificationAccess();\n notificationState.prefs.enabled=true;\n saveNotificationPrefs();\n updateNotificationSettingsUI();\n if(!notificationState.initialised)await pollNewMail();\n startNotificationPolling();\n toast(\"Sonalit mailbox alerts enabled.\");\n}\nfunction startNotificationPolling(){\n if(notificationState.timer)clearInterval(notificationState.timer);\n if(!notificationState.prefs.enabled)return;\n pollNewMail();\n notificationState.timer=setInterval(()=>{if(document.visibilityState===\"visible\")pollNewMail(false);},45000);\n}\nfunction playBrowserTone(kind){\n const AudioContextClass=window.AudioContext||window.webkitAudioContext;\n if(!AudioContextClass)return;\n try{\n  const context=new AudioContextClass(),notes=kind===\"ops\"?[520,760,980]:[880,660];\n  let offset=0;\n  notes.forEach((frequency,index)=>{\n   const oscillator=context.createOscillator(),gain=context.createGain();\n   oscillator.type=\"sine\";oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.0001,context.currentTime+offset);gain.gain.linearRampToValueAtTime(.12,context.currentTime+offset+.015);gain.gain.exponentialRampToValueAtTime(.0001,context.currentTime+offset+.12);\n   oscillator.connect(gain);gain.connect(context.destination);oscillator.start(context.currentTime+offset);oscillator.stop(context.currentTime+offset+.13);offset+=kind===\"ops\"?.15:.23;\n  });\n  setTimeout(()=>context.close().catch(()=>{}),1000);\n }catch(e){}\n}\nasync function deliverMailNotification(kind,thread){\n const channel=notificationChannels[kind],prefs=notificationState.prefs;\n const title=channel.label+\" mailbox\";\n const body=\"A new message has arrived. Open Sonalit Mail to read it.\";\n const channelId=prefs.sound?channel.sound:channel.silent;\n const id=nextNotificationId();\n if(notificationState.native){\n  await nativeNotificationCall(\"schedule\",{notifications:[{id,title,body,channelId,group:\"sonalit-mail-\"+kind,autoCancel:true,extra:{inbox:kind,threadId:String(thread.id||\"\")},schedule:{at:new Date(Date.now()+250)}}]});\n }else if(\"Notification\" in window&&Notification.permission===\"granted\"){\n  new Notification(title,{body,tag:\"sonalit-mail-\"+kind+\"-\"+String(thread.id||id),renotify:false});\n  if(prefs.sound)playBrowserTone(kind);\n }\n}\nasync function pollNewMail(){\n if(!notificationState.prefs.enabled||notificationState.polling||document.visibilityState!==\"visible\")return;\n notificationState.polling=true;\n const firstScan=!notificationState.initialised&&notificationState.seen.size===0;\n let unreadTotal=0;\n try{\n  for(const kind of [\"ops\",\"support\"]){\n   const result=await api(\"/threads?\"+new URLSearchParams({inbox:kind,folder:\"inbox\",limit:\"50\"}).toString());\n   const threads=Array.isArray(result.data)?result.data:[];\n   unreadTotal+=threads.filter(t=>!t.read).length;\n   for(const thread of threads){\n    const stamp=thread.received_at||thread.updated_at||thread.created_at||thread.email_count||\"\";\n    const key=kind+\":\"+String(thread.id||\"\")+\":\"+String(stamp);\n    if(notificationState.seen.has(key))continue;\n    if(firstScan||!notificationState.prefs[kind]){notificationState.seen.add(key);continue;}\n    try{await deliverMailNotification(kind,thread);notificationState.seen.add(key);}catch(error){console.warn(\"Sonalit Mail notification failed\",error);}\n   }\n  }\n  notificationState.initialised=true;\n  saveNotificationSeen();\n  setNotificationBadge(unreadTotal);\n  if($(\"notification-status\")&&notificationState.prefs.enabled)updateNotificationSettingsUI();\n }catch(error){\n  const status=$(\"notification-status\");if(status)status.textContent=\"Inbox check failed · retrying\";\n }finally{notificationState.polling=false;}\n}\nasync function testMailboxTone(kind){\n if(!notificationState.prefs.enabled)await enableMailNotifications();\n const channel=notificationChannels[kind];\n if(notificationState.native){\n  const id=nextNotificationId();\n  await nativeNotificationCall(\"schedule\",{notifications:[{id,title:channel.label+\" tone preview\",body:\"This is the distinct \"+channel.label+\" notification sound.\",channelId:notificationState.prefs.sound?channel.sound:channel.silent,schedule:{at:new Date(Date.now()+250)}}]});\n }else{\n  if(notificationState.prefs.sound)playBrowserTone(kind);\n  if(\"Notification\" in window&&Notification.permission===\"granted\")new Notification(channel.label+\" tone preview\",{body:\"This is the distinct \"+channel.label+\" notification sound.\"});\n }\n}\nasync function restoreNotificationAccess(){\n const cap=window.Capacitor;\n if(cap&&typeof cap.getPlatform===\"function\"&&cap.getPlatform()===\"android\"){\n  const check=nativeNotificationCall(\"checkPermissions\",{});if(!check){notificationState.native=false;return false;}const status=await check;\n  if(status&&status.display===\"granted\"){notificationState.native=true;await prepareNativeNotificationChannels();return true;}\n  notificationState.native=true;return false;\n }\n if(\"Notification\" in window&&Notification.permission===\"granted\"){notificationState.native=false;return true;}\n notificationState.native=false;return false;\n}\nlet notificationActionListenerInstalled=false;\nfunction installNotificationActionListener(){\n const cap=window.Capacitor;\n const headers=cap&&Array.isArray(cap.PluginHeaders)?cap.PluginHeaders:[];\n if(!cap||typeof cap.nativeCallback!==\"function\"||notificationActionListenerInstalled||!headers.some(h=>h&&h.name===\"LocalNotifications\"))return;\n try{\n  cap.nativeCallback(\"LocalNotifications\",\"addListener\",{eventName:\"localNotificationActionPerformed\"},action=>{\n   const notification=action&&action.notification?action.notification:action;\n   const extra=notification&&notification.extra?notification.extra:{};\n   const inbox=extra.inbox===\"support\"?\"support\":extra.inbox===\"ops\"?\"ops\":null;\n   const threadId=String(extra.threadId||\"\");\n   if(!inbox||!threadId)return;\n   state.inbox=inbox;state.folder=\"inbox\";state.filter=\"all\";state.selected=null;state.detail=null;\n   $(\"layout\").classList.remove(\"show-reader\");\n   loadThreads().then(()=>openThread(threadId));\n  });\n  notificationActionListenerInstalled=true;\n }catch(error){console.warn(\"Sonalit Mail notification action listener unavailable\",error);}\n}\nfunction initNotificationControls(){\n installNotificationActionListener();\n readNotificationPrefs();readNotificationSeen();updateNotificationSettingsUI();\n $(\"notification-settings\").addEventListener(\"click\",openNotificationSettings);\n $(\"close-notifications\").addEventListener(\"click\",closeNotificationSettings);\n $(\"notification-modal\").addEventListener(\"click\",event=>{if(event.target===$(\"notification-modal\"))closeNotificationSettings();});\n $(\"notify-enabled\").addEventListener(\"change\",async event=>{\n  if(event.target.checked){try{await enableMailNotifications();}catch(error){event.target.checked=false;notificationState.prefs.enabled=false;saveNotificationPrefs();updateNotificationSettingsUI();toast(error.message);}}\n  else{notificationState.prefs.enabled=false;if(notificationState.timer)clearInterval(notificationState.timer);notificationState.timer=null;saveNotificationPrefs();updateNotificationSettingsUI();toast(\"Mailbox alerts paused.\");}\n });\n for(const key of [\"ops\",\"support\"]){\n  $(\"notify-\"+key).addEventListener(\"change\",event=>{notificationState.prefs[key]=event.target.checked;saveNotificationPrefs();updateNotificationSettingsUI();});\n }\n $(\"notify-sounds\").addEventListener(\"change\",event=>{notificationState.prefs.sound=event.target.checked;saveNotificationPrefs();updateNotificationSettingsUI();});\n $(\"test-ops-tone\").addEventListener(\"click\",()=>testMailboxTone(\"ops\").catch(error=>toast(error.message)));\n $(\"test-support-tone\").addEventListener(\"click\",()=>testMailboxTone(\"support\").catch(error=>toast(error.message)));\n document.addEventListener(\"visibilitychange\",()=>{if(document.visibilityState===\"visible\"&&notificationState.prefs.enabled)pollNewMail(false);});\n window.addEventListener(\"focus\",()=>{if(notificationState.prefs.enabled)pollNewMail(false);});\n if(notificationState.prefs.enabled){restoreNotificationAccess().then(ready=>{if(ready)startNotificationPolling();else $(\"notification-status\").textContent=\"PERMISSION REQUIRED · ENABLE IN SETTINGS\";});}\n}\n\nfunction currentInbox(){return state.inbox===\"ops\"?\"ops@sonalit.com\":\"support@sonalit.com\";}\n\nfunction safeLabelColor(label){const color=String(label&&label.color||\"\");return /^#[0-9a-f]{6}$/i.test(color)?color:\"#B77C4A\";}\nfunction labelBadgeMarkup(labels){\n if(!Array.isArray(labels))return \"\";\n return labels.filter(label=>label&&label.id&&label.name).slice(0,4).map(label=>'<span class=\"thread-tag custom-label-tag\" style=\"--label-color:'+safeLabelColor(label)+'\">'+escapeHtml(label.name)+'</span>').join(\"\");\n}\nfunction renderLabelNavigation(){\n const desktop=$(\"custom-labels\"),mobile=$(\"mobile-custom-labels\");\n const render=(container,isMobile)=>{\n  if(!container)return;\n  if(!state.labels.length){container.innerHTML=isMobile?'<span class=\"labels-none-mobile\">No labels yet</span>':'<span class=\"labels-none\">No labels yet</span>';return;}\n  container.innerHTML=state.labels.map(label=>{\n   const color=safeLabelColor(label),name=escapeHtml(label.name),id=escapeHtml(label.id);\n   return '<button type=\"button\" class=\"'+(isMobile?\"mobile-label\":\"rail-folder label-folder\")+'\" data-label-id=\"'+id+'\" title=\"Show '+name+'\"><i class=\"label-color-dot\" style=\"--label-color:'+color+'\"></i><span class=\"folder-name\">'+name+'</span></button>';\n  }).join(\"\");\n };\n render(desktop,false);render(mobile,true);setActiveButtons();\n}\nasync function loadLabels(){\n try{\n  const result=await api(\"/labels?inbox=\"+encodeURIComponent(state.inbox));\n  state.labels=Array.isArray(result.data)?result.data:[];\n  renderLabelNavigation();\n }catch(error){toast(\"Labels could not be loaded: \"+error.message);}\n}\nfunction renderLabelOptions(){\n const list=$(\"labels-list\");if(!list)return;\n const bulk=state.bulkLabelMode;\n const current=state.detail&&state.detail.thread&&Array.isArray(state.detail.thread.labels)?state.detail.thread.labels:[];\n const selected=new Set(current.map(label=>label&&label.id).filter(Boolean));\n list.innerHTML=state.labels.length?state.labels.map(label=>{\n  const color=safeLabelColor(label),checked=!bulk&&selected.has(label.id)?\" checked\":\"\",disabled=bulk?\"\":state.selected?\"\":\" disabled\";\n  return '<label class=\"label-choice\"><input type=\"checkbox\" value=\"'+escapeHtml(label.id)+'\"'+checked+disabled+'><span class=\"label-choice-swatch\" style=\"--label-color:'+color+'\"></span><span class=\"label-choice-name\">'+escapeHtml(label.name)+'</span></label>';\n }).join(\"\"):'<div class=\"labels-empty\">No labels in this mailbox yet. Create one below to get started.</div>';\n const context=$(\"labels-context\");\n if(context)context.textContent=bulk?\"Choose labels to add to or remove from \"+state.selectedThreads.size+\" selected conversations. Adding preserves labels already applied.\":state.selected?\"Apply or remove labels on this conversation.\":\"Create mailbox labels here, then apply them from any conversation.\";\n const heading=document.querySelector(\"#labels-modal .labels-section-heading span\");\n if(heading)heading.textContent=bulk?\"Apply to selected conversations\":\"Apply to this conversation\";\n const save=$(\"save-thread-labels\");if(save)save.hidden=bulk||!state.selected;\n const bulkActions=$(\"bulk-label-actions\");if(bulkActions)bulkActions.hidden=!bulk;\n}\nfunction openLabelManager(){\n state.bulkLabelMode=false;\n renderLabelOptions();\n $(\"labels-modal\").classList.add(\"open\");\n const name=$(\"new-label-name\");if(name)name.focus();\n}\nfunction openBulkLabelManager(){\n if(!state.selectedThreads.size)return toast(\"Select conversations before managing their labels.\");\n state.bulkLabelMode=true;\n renderLabelOptions();\n $(\"labels-modal\").classList.add(\"open\");\n}\nfunction closeLabelManager(){\n state.bulkLabelMode=false;\n const actions=$(\"bulk-label-actions\");if(actions)actions.hidden=true;\n $(\"labels-modal\").classList.remove(\"open\");\n}\nasync function createInboxLabel(event){\n if(event)event.preventDefault();\n const input=$(\"new-label-name\"),color=$(\"new-label-color\");\n const name=String(input&&input.value||\"\").trim(),hex=String(color&&color.value||\"\");\n if(!name)return toast(\"Enter a label name.\");\n if(name.length>64)return toast(\"Label names must be 64 characters or fewer.\");\n if(!/^#[0-9a-f]{6}$/i.test(hex))return toast(\"Choose a valid label colour.\");\n const button=$(\"create-label\");\n if(button){button.disabled=true;button.textContent=\"CREATING…\";}\n try{\n  await api(\"/labels\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,name,color:hex})});\n  if(input)input.value=\"\";\n  await loadLabels();\n  renderLabelOptions();\n  toast(\"Label created in \"+inboxLabels[state.inbox]+\".\");\n }catch(error){toast(error.message);}\n finally{if(button){button.disabled=false;button.textContent=\"CREATE LABEL\";}}\n}\nasync function saveThreadLabels(){\n if(!state.selected)return;\n const button=$(\"save-thread-labels\");\n const labelIds=Array.from(document.querySelectorAll(\"#labels-list input[type=checkbox]:checked\")).map(input=>input.value);\n if(button){button.disabled=true;button.textContent=\"SAVING…\";}\n try{\n  const result=await api(\"/thread-labels\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,labels:labelIds})});\n  const updated=Array.isArray(result.data)?result.data:[];\n  if(state.detail&&state.detail.thread)state.detail.thread.labels=updated;\n  const row=state.threads.find(thread=>thread.id===state.selected);if(row)row.labels=updated;\n  closeLabelManager();renderThreads();renderDetail();\n  toast(\"Conversation labels updated.\");\n }catch(error){toast(error.message);}\n finally{if(button){button.disabled=false;button.textContent=\"SAVE LABELS\";}}\n}\n\n\nconst MAIL_DENSITY_KEY=\"sonalit-mail-density-v1\";\nfunction applyMailDensity(value,persist){\n state.density=value===\"compact\"?\"compact\":\"comfortable\";\n document.documentElement.setAttribute(\"data-mail-density\",state.density);\n const button=$(\"density-toggle\");\n if(button){button.textContent=state.density===\"compact\"?\"COMPACT\":\"ROOMY\";button.title=state.density===\"compact\"?\"Switch to roomy message spacing\":\"Switch to compact message spacing\";}\n if(persist){try{localStorage.setItem(MAIL_DENSITY_KEY,state.density);}catch(error){}}\n}\nfunction initMailDensity(){\n let saved=\"comfortable\";\n try{const value=localStorage.getItem(MAIL_DENSITY_KEY);if(value===\"compact\"||value===\"comfortable\")saved=value;}catch(error){}\n applyMailDensity(saved,false);\n}\nfunction initNavCollapse(){\n const layout=$(\"layout\"),button=$(\"collapse-nav\");if(!layout||!button)return;\n const key=\"sonalit-mail-nav-collapsed-v1\";\n try{if(localStorage.getItem(key)===\"1\")layout.classList.add(\"nav-collapsed\");}catch(error){}\n function sync(){const collapsed=layout.classList.contains(\"nav-collapsed\");button.setAttribute(\"aria-pressed\",String(collapsed));button.setAttribute(\"aria-label\",collapsed?\"Expand navigation\":\"Collapse navigation\");button.title=collapsed?\"Expand navigation\":\"Collapse navigation\";}\n button.addEventListener(\"click\",()=>{layout.classList.toggle(\"nav-collapsed\");try{localStorage.setItem(key,layout.classList.contains(\"nav-collapsed\")?\"1\":\"0\");}catch(error){}sync();window.dispatchEvent(new Event(\"resize\"));});\n sync();\n}\nfunction initMailSplitter(){\n const layout=$(\"layout\"),grip=$(\"mail-splitter\");\n if(!layout||!grip)return;\n const key=\"sonalit-mail-splitter-width-v3\";\n const defaultWidth=420;\n let width=defaultWidth,dragging=false,startX=0,startWidth=defaultWidth;\n try{const saved=Number(localStorage.getItem(key));if(Number.isFinite(saved)&&saved>=260&&saved<=560)width=saved;}catch(error){}\n function limits(){\n  const tablet=window.matchMedia(\"(max-width:840px)\").matches;\n  const medium=window.matchMedia(\"(max-width:1160px)\").matches;\n  const min=tablet?260:medium?300:340;\n  const rail=tablet?62:medium?68:(layout.classList.contains(\"nav-collapsed\")?68:224);\n  const divider=tablet?8:10;\n  const reader=tablet?220:medium?300:420;\n  return {min,max:Math.max(min,Math.min(560,layout.clientWidth-rail-divider-reader))};\n }\n function apply(value,persist){\n  const range=limits();\n  width=Math.max(range.min,Math.min(range.max,Math.round(value/10)*10));\n  layout.style.setProperty(\"--mail-list-width\",width+\"px\");\n  grip.setAttribute(\"aria-valuemin\",String(range.min));\n  grip.setAttribute(\"aria-valuemax\",String(range.max));\n  grip.setAttribute(\"aria-valuenow\",String(width));\n  grip.setAttribute(\"aria-valuetext\",\"Message list width \"+width+\" pixels\");\n  if(persist){try{localStorage.setItem(key,String(width));}catch(error){}}\n }\n grip.addEventListener(\"pointerdown\",event=>{\n  if(window.matchMedia(\"(max-width:640px)\").matches||event.button!==0)return;\n  event.preventDefault();dragging=true;startX=event.clientX;startWidth=width;\n  if(grip.setPointerCapture)grip.setPointerCapture(event.pointerId);\n  document.body.classList.add(\"mail-resizing\");\n });\n grip.addEventListener(\"pointermove\",event=>{if(dragging)apply(startWidth+event.clientX-startX,false);});\n function finish(event){\n  if(!dragging)return;\n  dragging=false;document.body.classList.remove(\"mail-resizing\");\n  if(event&&grip.hasPointerCapture&&grip.hasPointerCapture(event.pointerId))grip.releasePointerCapture(event.pointerId);\n  apply(width,true);\n }\n grip.addEventListener(\"pointerup\",finish);\n grip.addEventListener(\"pointercancel\",finish);\n grip.addEventListener(\"lostpointercapture\",finish);\n grip.addEventListener(\"dblclick\",()=>apply(defaultWidth,true));\n grip.addEventListener(\"keydown\",event=>{\n  const range=limits();let next=width;\n  if(event.key===\"ArrowLeft\")next-=event.shiftKey?60:20;\n  else if(event.key===\"ArrowRight\")next+=event.shiftKey?60:20;\n  else if(event.key===\"Home\")next=range.min;\n  else if(event.key===\"End\")next=range.max;\n  else return;\n  event.preventDefault();apply(next,true);\n });\n window.addEventListener(\"resize\",()=>apply(width,false),{passive:true});\n apply(width,false);\n}\nfunction mailCommandItems(){\n const hasThread=!!state.selected;\n const read=!!(state.detail&&state.detail.thread&&state.detail.thread.read);\n const items=[\n  {id:\"compose\",label:\"Compose a new message\",description:\"Start a new outbound email\",glyph:\"＋\",shortcut:\"C\",run:()=>showCompose()},\n  {id:\"search\",label:\"Search mail\",description:\"Find a sender, subject, recipient or message content\",glyph:\"⌕\",shortcut:\"/\",run:()=>{$(\"search\").focus();$(\"search\").select();}},\n  {id:\"notifications\",label:\"Notification settings\",description:\"Configure Operations and Support alert tones\",glyph:\"◉\",shortcut:\"\",run:()=>openNotificationSettings()},\n  {id:\"density\",label:state.density===\"compact\"?\"Use roomy message list\":\"Use compact message list\",description:\"Change the amount of space between conversations\",glyph:\"☷\",shortcut:\"\",run:()=>applyMailDensity(state.density===\"compact\"?\"comfortable\":\"compact\",true)},\n  {id:\"switch-ops\",label:\"Switch to Operations\",description:\"Open ops@sonalit.com\",glyph:\"O\",shortcut:\"\",run:()=>{const button=document.querySelector('[data-mailbox=\"ops\"]');if(button)button.click();}},\n  {id:\"switch-support\",label:\"Switch to Support\",description:\"Open support@sonalit.com\",glyph:\"S\",shortcut:\"\",run:()=>{const button=document.querySelector('[data-mailbox=\"support\"]');if(button)button.click();}}\n ];\n if(hasThread){\n  items.splice(2,0,\n   {id:\"toggle-read\",label:read?\"Mark conversation unread\":\"Mark conversation read\",description:\"Change read status for this conversation\",glyph:\"✓\",shortcut:\"U\",run:()=>threadAction({read:!read})},\n   {id:\"archive\",label:\"Archive conversation\",description:\"Move this conversation out of the inbox\",glyph:\"↧\",shortcut:\"A\",run:()=>threadAction({folder:\"archive\"})},\n   {id:\"labels\",label:\"Manage conversation labels\",description:\"Apply or remove coloured mailbox labels\",glyph:\"#\",shortcut:\"L\",run:()=>openLabelManager()},\n   {id:\"forward\",label:\"Forward latest message\",description:\"Send this conversation to another recipient\",glyph:\"↗\",shortcut:\"F\",run:()=>showForward()}\n  );\n }\n return items;\n}\nfunction renderCommandResults(query){\n const list=$(\"command-results\");if(!list)return;\n const needle=String(query||\"\").trim().toLowerCase();\n const items=mailCommandItems().filter(item=>(item.label+\" \"+item.description).toLowerCase().includes(needle));\n state.commandActiveIndex=0;\n list.innerHTML=items.length?items.map((item,index)=>'<button type=\"button\" class=\"command-result'+(index===0?\" active\":\"\")+'\" role=\"option\" aria-selected=\"'+(index===0?\"true\":\"false\")+'\" data-command=\"'+item.id+'\"><span class=\"command-result-glyph\">'+escapeHtml(item.glyph)+'</span><span class=\"command-result-copy\"><strong>'+escapeHtml(item.label)+'</strong><small>'+escapeHtml(item.description)+'</small></span>'+(item.shortcut?'<kbd>'+escapeHtml(item.shortcut)+'</kbd>':'')+'</button>').join(\"\"):'<div class=\"command-no-results\">No matching commands. Try another search.</div>';\n}\nfunction setCommandActive(index){\n const items=Array.from(document.querySelectorAll(\"#command-results [data-command]\"));\n if(!items.length)return;\n state.commandActiveIndex=(index+items.length)%items.length;\n items.forEach((item,i)=>{item.classList.toggle(\"active\",i===state.commandActiveIndex);item.setAttribute(\"aria-selected\",i===state.commandActiveIndex?\"true\":\"false\");});\n const active=items[state.commandActiveIndex];if(active&&typeof active.scrollIntoView===\"function\")active.scrollIntoView({block:\"nearest\"});\n}\nfunction closeCommandPalette(){$(\"command-modal\").classList.remove(\"open\");}\nfunction openCommandPalette(){\n renderCommandResults(\"\");\n $(\"command-modal\").classList.add(\"open\");\n const input=$(\"command-search\");input.value=\"\";input.focus();\n}\nfunction runMailCommand(id){\n const item=mailCommandItems().find(command=>command.id===id);if(!item)return;\n closeCommandPalette();item.run();\n}\n\nfunction currentFolderLabel(){return folderLabels[state.folder]||\"Inbox\";}\nfunction syncFolderDisclosure(){const button=$(\"folder-disclosure\"),current=$(\"folder-current\");const label=currentFolderLabel();if(current)current.textContent=label;if(button){const expanded=button.getAttribute(\"aria-expanded\")===\"true\";button.setAttribute(\"aria-label\",(expanded?\"Hide\":\"Show\")+\" mail folders. Current folder: \"+label+\".\");}}\nfunction setFolderDisclosure(expanded,returnFocus){const nav=document.querySelector(\".folder-strip\"),button=$(\"folder-disclosure\");if(!nav||!button)return;nav.classList.toggle(\"is-expanded\",!!expanded);button.setAttribute(\"aria-expanded\",String(!!expanded));syncFolderDisclosure();if(returnFocus&&button.getClientRects().length)button.focus();}\nfunction setActiveButtons(){document.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.mailbox===state.inbox));document.querySelectorAll(\"[data-folder]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.folder===state.folder));document.querySelectorAll(\"[data-filter]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.filter===state.filter));document.querySelectorAll(\"[data-label-id]\").forEach(b=>b.classList.toggle(\"active\",b.dataset.labelId===state.activeLabel));syncFolderDisclosure();}\nasync function loadThreads(options){\n const append=!!(options&&options.append);\n if(append&&(state.busy||state.loadingMore||!state.hasMore||!state.threads.length))return;\n const seq=++state.requestSeq;\n if(append)state.loadingMore=true;else{state.busy=true;state.loadingMore=false;state.threads=[];state.hasMore=false;if(!(options&&options.preserveSelection))state.selectedThreads.clear();updateBulkToolbar();}\n $(\"folder-title\").textContent=state.folder.charAt(0).toUpperCase()+state.folder.slice(1);\n const activeLabel=state.labels.find(label=>label.id===state.activeLabel);$(\"list-meta\").textContent=inboxLabels[state.inbox]+\" · \"+currentInbox()+(activeLabel?\" · \"+activeLabel.name:\"\")+(state.search.trim()?\" · SEARCH\":\"\");\n $(\"account-address\").textContent=currentInbox();$(\"compose-from\").textContent=\"From: \"+currentInbox();setActiveButtons();\n try{\n  const params=new URLSearchParams({inbox:state.inbox,limit:\"60\"});if(state.folder!==\"drafts\")params.set(\"folder\",state.folder);\n  if(state.filter===\"unread\")params.set(\"read\",\"false\");\n  const parsedSearch=parseSearchQuery(state.search);if(parsedSearch.terms)params.set(\"query\",parsedSearch.terms.slice(0,256));if(state.activeLabel&&state.folder!==\"drafts\")params.set(\"labels\",state.activeLabel);\n  if(append)params.set(\"after\",state.threads[state.threads.length-1].id);\n  const endpoint=state.folder===\"drafts\"?\"/drafts\":\"/threads\";const res=await api(endpoint+\"?\"+params.toString());\n  if(seq!==state.requestSeq)return;\n  if(!Array.isArray(res.data))throw new Error(\"Unexpected thread response.\");\n  state.threads=append?state.threads.concat(res.data):res.data;state.hasMore=res.has_more===true;state.loadingMore=false;\n  $(\"thread-count\").textContent=String(state.threads.length).padStart(2,\"0\")+(state.hasMore?\"+\":\"\")+\" threads\";\n  const unread=state.threads.filter(t=>!t.read).length;$(\"inbox-count\").textContent=state.folder===\"inbox\"?(unread||\"\"):\"\";\n  renderThreads();\n }catch(e){if(seq===state.requestSeq)toast(e.message);}finally{if(seq===state.requestSeq){state.busy=false;state.loadingMore=false;}}\n}\nfunction renderThreads(){\n const list=$(\"thread-list\"),filters=parseSearchQuery(state.search);\n const items=state.threads.filter(t=>matchesSearch(t,filters));\n if(!items.length&&!state.hasMore){list.innerHTML='<div class=\"stream-empty\"><div class=\"stream-empty-title\">Nothing here yet</div><p>No conversations match this view. Adjust the search or check another folder.</p></div>';updateBulkToolbar();return;}\n list.innerHTML=items.length?items.map((t,index)=>{\n  const isDraft=state.folder===\"drafts\";const sender=isDraft?\"Saved draft\":nameOf(t.from||\"Unknown sender\");const num=initials(sender);const recipients=(Array.isArray(t.to)?t.to:[]).map(displayRecipient).filter(Boolean);const recipientSummary=recipients.length===1?(\"To \"+recipients[0]):recipients.length>1?(\"To \"+recipients.length+\" recipients\"):\"\";const preview=isDraft?String(t.text||\"Saved for later\").slice(0,140):state.folder===\"sent\"?(recipientSummary||\"\"):String(t.preview||t.snippet||t.latest_message_preview||\"\").trim();\n  const mailState=t.mail_state||{};const stateTags=(mailState.starred?'<span class=\"thread-state-tag state-star\" title=\"Starred\">★</span>':\"\")+(mailState.flagStatus===\"flagged\"?'<span class=\"thread-state-tag state-flag\" title=\"Flagged\">⚑</span>':\"\")+(mailState.pinned?'<span class=\"thread-state-tag state-pin\" title=\"Pinned\">◆</span>':\"\")+(mailState.snoozedUntil?'<span class=\"thread-state-tag state-snooze\" title=\"Snoozed\">◷</span>':\"\");const tags=stateTags+(t.email_count>1?'<span class=\"thread-tag\">'+t.email_count+' MSG</span>':'')+(t.has_attachment?'<span class=\"thread-tag\">ATTACHMENT</span>':'')+(t.has_draft?'<span class=\"thread-tag draft-tag\">DRAFT</span>':'')+labelBadgeMarkup(t.labels);\n  return '<div class=\"thread-row '+(state.selectedThreads.has(t.id)?\"is-selected\":\"\")+'\"><label class=\"thread-select\" title=\"Select conversation\"><input type=\"checkbox\" data-select-thread=\"'+escapeHtml(t.id)+'\" '+(state.selectedThreads.has(t.id)?'checked':'')+'><span></span></label><button type=\"button\" class=\"thread '+(state.selected===t.id?\"selected\":\"\")+' '+(!t.read?'unread':'')+'\" data-thread=\"'+escapeHtml(t.id)+'\" style=\"--thread-delay:'+Math.min(index,12)*42+'ms\" aria-label=\"Open '+escapeHtml(t.subject||\"conversation\")+'\"><span class=\"thread-index\">'+num+'</span><span class=\"thread-signal\"><i></i></span><span class=\"thread-main\"><span class=\"thread-top\"><span class=\"thread-sender\">'+escapeHtml(sender)+'</span><time class=\"thread-date\">'+escapeHtml(shortDate(isDraft?(t.updated_at||t.created_at):t.received_at))+'</time></span><span class=\"thread-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</span><span class=\"thread-preview\">'+escapeHtml(preview)+'</span><span class=\"thread-bottom\">'+(!t.read?'<span class=\"thread-unread\">Unread</span>':\"\")+tags+'</span></span><span class=\"thread-open\" aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"thread-star\" data-thread-star=\"'+escapeHtml(t.id)+'\" aria-label=\"'+(mailState.starred?'Remove star':'Add star')+'\" aria-pressed=\"'+String(!!mailState.starred)+'\">'+(mailState.starred?'★':'☆')+'</button></div>';\n }).join(\"\"):'<div class=\"stream-empty\"><div class=\"stream-empty-title\">No matches on this page</div><p>Load the next page to continue searching.</p></div>';\n if(state.hasMore){const wrap=document.createElement(\"div\"),more=document.createElement(\"button\");wrap.className=\"list-more\";more.type=\"button\";more.id=\"load-more\";more.textContent=state.loadingMore?\"Loading…\":\"Load more\";more.disabled=state.loadingMore;wrap.appendChild(more);list.appendChild(wrap);more.addEventListener(\"click\",()=>loadThreads({append:true}));}\n list.querySelectorAll(\"[data-select-thread]\").forEach(input=>input.addEventListener(\"change\",()=>{const id=input.dataset.selectThread;if(input.checked){if(!state.selectedThreads.has(id)&&state.selectedThreads.size>=20){input.checked=false;toast(\"You can select up to 20 conversations per bulk action.\");return;}state.selectedThreads.add(id);}else state.selectedThreads.delete(id);const row=input.closest(\".thread-row\");if(row)row.classList.toggle(\"is-selected\",input.checked);updateBulkToolbar();}));\n list.querySelectorAll(\"[data-thread]\").forEach(btn=>btn.addEventListener(\"click\",()=>state.folder===\"drafts\"?openDraft(btn.dataset.thread):openThread(btn.dataset.thread)));\n list.querySelectorAll(\"[data-thread-star]\").forEach(button=>button.addEventListener(\"click\",async event=>{\n  event.preventDefault();event.stopPropagation();\n  const thread=state.threads.find(item=>item.id===button.dataset.threadStar);if(!thread)return;\n  const next=!Boolean(thread.mail_state&&thread.mail_state.starred);button.disabled=true;\n  try{\n   const result=await api(\"/thread-state\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:thread.id,starred:next})});\n   thread.mail_state=result.data||Object.assign({},thread.mail_state||{},{starred:next});\n   renderThreads();toast(next?\"Conversation starred.\":\"Star removed.\");\n  }catch(error){button.disabled=false;toast(\"Could not update star: \"+error.message);}\n }));\n  updateBulkToolbar();\n}\nfunction emailBody(e){\n const html=e.html||e.html_body||e.body_html;\n if(html){\n  const frame=document.createElement(\"iframe\");\n  frame.className=\"message-html-frame\";\n  frame.setAttribute(\"sandbox\",\"allow-same-origin\");\n  frame.setAttribute(\"title\",\"Formatted email message\");\n  frame.setAttribute(\"referrerpolicy\",\"no-referrer\");\n  const policy=\"default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'\";\n  const readerCss=`\n   :root{color-scheme:dark!important;background:#070b12!important}\n   html,body{box-sizing:border-box!important;width:100%!important;min-height:0!important;height:auto!important;max-height:none!important;margin:0!important;padding:0!important;background:#070b12!important;background-color:#070b12!important;color:#dce6f1!important;color-scheme:dark!important;overflow-wrap:anywhere!important}\n   body{max-width:940px!important;margin:0 auto!important;padding:16px clamp(14px,3vw,22px) 18px!important;font-family:Arial,Helvetica,sans-serif!important;font-size:14px!important;line-height:1.72!important;overflow-wrap:anywhere!important;word-wrap:break-word!important}\n   body *{box-sizing:border-box!important;color:#dce6f1!important;border-color:#354a60!important;text-shadow:none!important;background-color:#101b29!important;background-image:none!important}\n   body [style*=\"background\" i],body [bgcolor],body table,body td,body th{background:#101b29!important;background-color:#101b29!important;background-image:none!important}\n   body>table,body>div,body>main,body>section,body>article{background:#0b1420!important;background-color:#0b1420!important}\n   body p,body li,body span,body strong,body b,body em,body font{background-color:transparent!important}\n   h1,h2,h3,h4,h5,h6{margin:1.15em 0 .5em!important;color:#edf3fa!important;line-height:1.25!important;font-weight:750!important}\n   h1{font-size:1.8em!important}h2{font-size:1.5em!important}h3{font-size:1.25em!important}h4,h5,h6{font-size:1.08em!important}\n   a,a:visited,a *{color:#e1c27c!important;text-decoration:underline!important;text-decoration-color:rgba(225,194,124,.58)!important;text-underline-offset:2px!important;overflow-wrap:anywhere!important}\n   blockquote{margin:1.15em 0!important;padding:.2em 0 .2em 1.05em!important;border-left:2px solid #b99c62!important;background:#0d1724!important;color:#aebdcb!important}\n   ul,ol{margin:0 0 1.05em!important;padding-left:1.55em!important}li{margin:.28em 0!important}\n   img,picture,video,svg,canvas{max-width:100%!important;height:auto!important;background:transparent!important;filter:none!important}\n   table{max-width:100%!important;width:auto;min-height:0!important;height:auto!important;border-color:#354a60!important}\n   tr,td,th{min-height:0!important;height:auto!important;overflow-wrap:anywhere!important;word-break:normal!important}\n   pre,code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace!important;overflow-wrap:anywhere!important;background:#101b29!important;color:#dce6f1!important}\n   pre{max-width:100%!important;padding:12px 14px!important;border:1px solid #344a60!important;border-radius:9px!important;white-space:pre-wrap!important}\n   hr{border:0!important;border-top:1px solid #52647a!important;margin:1.35em 0!important}\n   [style*=\"color\" i]{color:#dce6f1!important}\n   @media(max-width:620px){body{padding:14px!important;font-size:14px!important}table{max-width:100%!important}body>table,body>div{max-width:100%!important}}\n  `;\n  const raw=String(html);\n  const style=\"<style>\"+readerCss+\"</style>\";\n  const closeBody=/<\\/body\\s*>/i;\n  const rendered=closeBody.test(raw)?raw.replace(closeBody,style+\"</body>\"):raw+style;\n  frame.srcdoc='<meta http-equiv=\"Content-Security-Policy\" content=\"'+policy+'\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">'+rendered;\n  frame.addEventListener(\"load\",()=>{\n   let documentRef;\n   try{documentRef=frame.contentDocument;}catch(error){return;}\n   if(!documentRef)return;\n   let measured=0,queued=false;\n   const fit=()=>{\n    if(queued)return;\n    queued=true;\n    requestAnimationFrame(()=>{\n     queued=false;\n     try{\n      const doc=frame.contentDocument;if(!doc)return;\n      const root=doc.documentElement,body=doc.body;\n      const height=Math.ceil(Math.max(root?root.scrollHeight:0,root?root.offsetHeight:0,body?body.scrollHeight:0,body?body.offsetHeight:0,260)+2);\n      if(Math.abs(height-measured)>2){measured=height;frame.style.height=height+\"px\";}\n     }catch(error){}\n    });\n   };\n   fit();\n   if(typeof ResizeObserver===\"function\"){\n    const observer=new ResizeObserver(fit);\n    if(frame.parentElement)observer.observe(frame.parentElement);\n    if(documentRef.documentElement)observer.observe(documentRef.documentElement);\n    if(documentRef.body)observer.observe(documentRef.body);\n    frame._sonalitEmailResizeObserver=observer;\n   }\n   if(documentRef.fonts&&documentRef.fonts.ready)documentRef.fonts.ready.then(fit).catch(()=>{});\n  });\n  return frame;\n }\n const plain=document.createElement(\"div\");\n plain.className=\"message-plain\";\n plain.textContent=e.text||e.text_body||e.body||\"(No message body provided.)\";\n return plain;\n}\nfunction parseSearchQuery(raw){\n const filters={terms:\"\",from:[],to:[],subject:[],after:null,before:null,attachment:false,read:null,labels:[]};\n const terms=[];\n const tokens=String(raw||\"\").match(/(?:[^\\s\"]+:\"[^\"]*\"|\"[^\"]*\"|\\S+)/g)||[];\n for(const token of tokens){\n  const match=token.match(/^([a-z]+):(?:\"([^\"]*)\"|(.+))$/i);\n  if(!match){terms.push(token.replace(/^\"|\"$/g,\"\"));continue;}\n  const key=match[1].toLowerCase(),value=String(match[2]!==undefined?match[2]:match[3]||\"\").trim();\n  if(!value)continue;\n  if(key===\"from\"||key===\"to\"||key===\"subject\")filters[key].push(value.toLowerCase());\n  else if(key===\"after\"||key===\"before\"){const date=new Date(value+\"T00:00:00Z\");if(!Number.isNaN(date.getTime()))filters[key]=date.getTime();else terms.push(token);}\n  else if(key===\"has\"&&value.toLowerCase()===\"attachment\")filters.attachment=true;\n  else if(key===\"is\"&&value.toLowerCase()===\"unread\")filters.read=false;\n  else if(key===\"is\"&&value.toLowerCase()===\"read\")filters.read=true;\n  else if(key===\"label\")filters.labels.push(value.toLowerCase());\n  else terms.push(token);\n }\n filters.terms=terms.join(\" \").trim();\n return filters;\n}\nfunction matchesSearch(thread,filters){\n for(const value of filters.from){if(!String(thread.from||\"\").toLowerCase().includes(value))return false;}\n const recipients=Array.isArray(thread.to)?thread.to.join(\" \"):String(thread.to||\"\");\n for(const value of filters.to){if(!recipients.toLowerCase().includes(value))return false;}\n const subject=String(thread.subject||\"\").toLowerCase();for(const value of filters.subject){if(!subject.includes(value))return false;}\n if(filters.attachment&&!Boolean(thread.has_attachment||thread.has_attachments||(Array.isArray(thread.attachments)&&thread.attachments.length)))return false;\n if(filters.read!==null&&Boolean(thread.read)!==filters.read)return false;\n const stamp=Date.parse(thread.received_at||thread.latest_message_at||thread.updated_at||thread.created_at||\"\");\n if(filters.after!==null&&(!Number.isFinite(stamp)||stamp<filters.after))return false;\n if(filters.before!==null&&(!Number.isFinite(stamp)||stamp>=filters.before))return false;\n if(filters.labels.length){\n  const rawLabels=Array.isArray(thread.labels)?thread.labels:[];\n  const values=rawLabels.map(item=>String(item&&typeof item===\"object\"?(item.id||item.name||\"\"):item).toLowerCase());\n  const wanted=filters.labels.map(value=>{const known=state.labels.find(label=>String(label.name||\"\").toLowerCase()===value||String(label.id||\"\").toLowerCase()===value);return known?String(known.id||known.name).toLowerCase():value;});\n  if(!wanted.every(value=>values.includes(value)))return false;\n }\n return true;\n}\nfunction updateBulkToolbar(){\n const toolbar=$(\"bulk-toolbar\"),count=$(\"selected-count\"),all=$(\"select-visible\"),list=$(\"thread-list\");\n if(!toolbar||!count||!all||!list)return;\n const ids=Array.from(list.querySelectorAll(\"[data-select-thread]\")).map(input=>input.dataset.selectThread);\n const selected=state.selectedThreads.size;\n toolbar.hidden=selected===0;\n count.textContent=selected+\" selected\";\n all.checked=ids.length>0&&ids.every(id=>state.selectedThreads.has(id));\n all.indeterminate=ids.some(id=>state.selectedThreads.has(id))&&!all.checked;\n}\nfunction toggleVisibleSelection(checked){\n const ids=Array.from($(\"thread-list\").querySelectorAll(\"[data-select-thread]\")).map(input=>input.dataset.selectThread);\n if(!checked){ids.forEach(id=>state.selectedThreads.delete(id));}\n else{const remaining=Math.max(0,20-state.selectedThreads.size);const add=ids.filter(id=>!state.selectedThreads.has(id));add.slice(0,remaining).forEach(id=>state.selectedThreads.add(id));if(add.length>remaining)toast(\"Bulk actions are limited to 20 conversations. The first 20 selected are ready.\");}\n renderThreads();\n}\nasync function runBulkLabelAction(action){\n const ids=Array.from(state.selectedThreads).slice(0,20);\n const labelIds=Array.from(document.querySelectorAll(\"#labels-list input[type=checkbox]:checked\")).map(input=>input.value);\n if(!ids.length)return toast(\"Select conversations first.\");\n if(!labelIds.length)return toast(\"Choose at least one label.\");\n const buttons=[$(\"bulk-label-add\"),$(\"bulk-label-remove\")].filter(Boolean);\n buttons.forEach(button=>button.disabled=true);\n try{\n  const result=await api(\"/bulk-labels\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadIds:ids,labelIds,action})});\n  const failed=Array.isArray(result.failed)?result.failed:[];\n  const succeeded=Array.isArray(result.succeeded)?result.succeeded:[];\n  succeeded.forEach(item=>{\n   const row=state.threads.find(thread=>thread.id===item.threadId);\n   if(row&&Array.isArray(item.labels))row.labels=item.labels;\n   if(state.detail&&state.detail.thread&&state.detail.thread.id===item.threadId&&Array.isArray(item.labels))state.detail.thread.labels=item.labels;\n  });\n  state.selectedThreads=new Set(failed.map(item=>String(item.threadId||\"\")));\n  closeLabelManager();renderThreads();if(state.detail)renderDetail();\n  const verb=action===\"add\"?\"added to\":\"removed from\";\n  toast(failed.length?labelIds.length+\" label(s) \"+verb+\" \"+succeeded.length+\" conversations; \"+failed.length+\" failed. Failed conversations remain selected.\":labelIds.length+\" label(s) \"+verb+\" \"+succeeded.length+\" conversations.\");\n  await loadThreads({preserveSelection:true});\n }catch(error){toast(\"Bulk label update failed: \"+error.message);}\n finally{buttons.forEach(button=>button.disabled=false);updateBulkToolbar();}\n}\n\nasync function runBulkAction(action){\n const ids=Array.from(state.selectedThreads);if(!ids.length)return;\n const labels={\"mark-read\":\"mark as read\",\"mark-unread\":\"mark as unread\",\"archive\":\"archive\",\"spam\":\"move to spam\",\"trash\":\"move to trash\",\"star\":\"starred\",\"unstar\":\"unstarred\",\"flag\":\"flagged\",\"clear-flag\":\"cleared follow-up flags\",\"pin\":\"pinned\",\"unpin\":\"unpinned\",\"snooze\":\"snoozed until tomorrow\",\"unsnooze\":\"unsnoozed\"};\n if((action===\"trash\"||action===\"spam\")&&!window.confirm(\"Move \"+ids.length+\" selected conversations to \"+(action===\"trash\"?\"Trash\":\"Spam\")+\"?\"))return;\n const buttons=Array.from(document.querySelectorAll(\"[data-bulk-action]\"));buttons.forEach(button=>button.disabled=true);\n try{\n  const payload={inbox:state.inbox,threadIds:ids,action};if(action===\"snooze\")payload.snoozedUntil=snoozePreset(\"tomorrow\");\n  const result=await api(\"/bulk-action\",{method:\"POST\",body:JSON.stringify(payload)});\n  const failed=Array.isArray(result.failed)?result.failed:[];\n  state.selectedThreads=new Set(failed.map(item=>String(item.threadId||\"\")));\n  const completed=Number(result.successCount||0);\n  toast(failed.length?completed+\" updated; \"+failed.length+\" failed. Failed conversations remain selected.\":completed+\" conversations \"+(labels[action]||\"updated\")+\".\");\n  await loadThreads({preserveSelection:true});\n }catch(error){toast(\"Bulk action failed: \"+error.message);}\n finally{buttons.forEach(button=>button.disabled=false);updateBulkToolbar();}\n}\nasync function openThread(id){\n state.selected=id;$(\"layout\").classList.add(\"show-reader\");renderThreads();$(\"reader\").innerHTML='<div class=\"reader-loading\"><i></i><span>Opening message…</span></div>';\n try{const d=await api(\"/thread?inbox=\"+state.inbox+\"&id=\"+encodeURIComponent(id));state.detail=d;renderDetail();}\n catch(e){$(\"reader\").innerHTML='<div class=\"reader-failure\"><div class=\"reader-kicker\">MESSAGE ERROR</div><h2>Unable to open this message.</h2><p>'+escapeHtml(e.message)+'</p></div>';}\n}\nfunction renderDetail(){\n const d=state.detail;if(!d)return;\n const t=d.thread||{},messages=d.emails||[],headerSender=messages.length?messages[messages.length-1].from:\"\";\n const head=document.createElement(\"div\");head.className=\"reader-head\";\n head.innerHTML='<div class=\"reader-topbar\"><button class=\"reader-back\" id=\"back-list\" type=\"button\" aria-label=\"Back to inbox\" title=\"Back to inbox\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m15 18-6-6 6-6M9 12h12\"/></svg><span class=\"visually-hidden\">Back to inbox</span></button><div class=\"reader-path\"><i></i> '+escapeHtml(inboxLabels[state.inbox]||\"MAILBOX\")+' <span>/</span> '+messages.length+' messages</div><div class=\"reader-tools\"><button class=\"reader-action\" id=\"mark-read\" type=\"button\" title=\"Mark read\" aria-label=\"Mark read\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 12.5 9 17l11-11\"/></svg><span class=\"visually-hidden\">Mark read</span></button><button class=\"reader-action metadata-action\" id=\"star-thread\" type=\"button\" title=\"Star conversation\" aria-label=\"Star conversation\" aria-pressed=\"false\"><span class=\"metadata-glyph\" aria-hidden=\"true\">☆</span><span class=\"visually-hidden\">Star</span></button><button class=\"reader-action\" id=\"archive-thread\" type=\"button\" title=\"Archive conversation\" aria-label=\"Archive conversation\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 5h18v4H3z\"/><path d=\"M5 9v10h14V9M9 13h6\"/></svg><span class=\"visually-hidden\">Archive</span></button><button class=\"reader-action\" id=\"forward-thread\" type=\"button\" title=\"Forward latest message\" aria-label=\"Forward latest message\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 5h5v5\"/><path d=\"m19 5-9 9\"/><path d=\"M18 13v5H5V5h5\"/></svg><span class=\"visually-hidden\">Forward</span></button><details class=\"reader-more\"><summary class=\"reader-more-trigger\" aria-label=\"More conversation actions\" title=\"More actions\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/></svg><span class=\"visually-hidden\">More actions</span></summary><div class=\"reader-more-menu\"><button class=\"reader-action metadata-action\" id=\"flag-thread\" type=\"button\" title=\"Flag for follow-up\" aria-label=\"Flag for follow-up\" aria-pressed=\"false\"><span class=\"metadata-glyph\" aria-hidden=\"true\">⚑</span><span>Flag for follow-up</span></button><button class=\"reader-action metadata-action\" id=\"pin-thread\" type=\"button\" title=\"Pin conversation\" aria-label=\"Pin conversation\" aria-pressed=\"false\"><span class=\"metadata-glyph\" aria-hidden=\"true\">◆</span><span>Pin conversation</span></button><div class=\"snooze-menu-items\"><button type=\"button\" data-snooze-hours=\"4\">Snooze · 4 hours</button><button type=\"button\" data-snooze=\"tomorrow\">Snooze · Tomorrow, 09:00</button><button type=\"button\" data-snooze=\"next-week\">Snooze · Monday, 09:00</button><button type=\"button\" id=\"unsnooze-thread\">Remove snooze</button></div><button class=\"reader-action\" id=\"labels-thread\" type=\"button\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 13 13 20 3 10V3h7z\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"1\"/></svg><span>Manage labels</span></button><button class=\"reader-action\" id=\"spam-thread\" type=\"button\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8.5 8.5 7 7m0-7-7 7\"/></svg><span>Report spam</span></button><button class=\"reader-action\" id=\"trash-thread\" type=\"button\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3\"/></svg><span>Delete conversation</span></button><button class=\"reader-action\" id=\"restore-thread\" type=\"button\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 11a8 8 0 1 1 2 6\"/><path d=\"M4 4v7h7\"/></svg><span>Move to inbox</span></button></div></details></div></div><div class=\"reader-title-wrap\"><div class=\"reader-kicker\">CONVERSATION</div><h1 class=\"reader-subject\">'+escapeHtml(t.subject||\"(no subject)\")+'</h1><div class=\"reader-from\">'+escapeHtml(headerSender)+' <span>·</span> '+messages.length+' message'+(messages.length===1?\"\":\"s\")+'</div></div>'\n const scroll=document.createElement(\"div\");scroll.className=\"message-scroll\";\n messages.forEach((e,index)=>{\n  const card=document.createElement(\"article\");card.className=\"message\";\n  const from=e.from||\"Unknown sender\";\n  const rawRecipients=Array.isArray(e.to)?e.to:(e.to?[e.to]:[]);\n  const recipients=rawRecipients.map(displayRecipient).filter(Boolean);\n  card.innerHTML='<div class=\"message-index\"><span>TRANSMISSION</span><b>'+String(index+1).padStart(2,\"0\")+'</b></div><div class=\"message-head\"><div class=\"avatar\">'+escapeHtml(initials(from))+'</div><div class=\"message-ident\"><div class=\"message-name\">'+escapeHtml(nameOf(from))+'</div><div class=\"message-address\">'+escapeHtml(address(from))+'</div></div><time class=\"message-time\">'+escapeHtml(shortDate(e.received_at||e.created_at))+'</time><div class=\"message-recipient\"><span>TO</span><strong>'+escapeHtml(recipients.join(\", \")||\"Recipient not provided\")+'</strong></div></div><div class=\"message-body\"></div>';\n  card.querySelector(\".message-body\").appendChild(emailBody(e));\n  const attachments=Array.isArray(e.attachments)?e.attachments:[];\n  if(attachments.length){\n   const strip=document.createElement(\"div\");strip.className=\"attachment-strip\";\n   attachments.forEach(file=>{if(!file||!file.id)return;const query=new URLSearchParams({inbox:state.inbox,threadId:state.selected,emailId:e.id,attachmentId:file.id});const link=document.createElement(\"a\");link.className=\"attachment-link\";link.href=\"/api/attachment?\"+query.toString();link.rel=\"noopener\";link.textContent=(file.filename||\"Attachment\")+\" · \"+(file.size?Math.max(1,Math.round(Number(file.size)/1024))+\" KB\":\"FILE\");link.title=\"Download \"+(file.filename||\"attachment\");strip.appendChild(link);});\n   if(strip.childElementCount)card.appendChild(strip);\n  }\n  scroll.appendChild(card);\n });\n const notesPanel=document.createElement(\"section\");notesPanel.className=\"internal-notes\";notesPanel.setAttribute(\"aria-label\",\"Private internal notes\");\n notesPanel.innerHTML='<div class=\"internal-notes-head\"><div><span class=\"eyebrow\">TEAM CONTEXT</span><strong>Internal notes</strong><small>Visible only to authorised Sonalit operators. Never sent to the recipient.</small></div><span class=\"internal-only\">PRIVATE</span></div><div class=\"internal-note-list\" id=\"internal-note-list\"><p class=\"internal-notes-loading\">Loading notes…</p></div><form class=\"internal-note-form\" id=\"internal-note-form\"><label for=\"internal-note-body\">Add an internal note</label><textarea id=\"internal-note-body\" maxlength=\"10000\" rows=\"2\" placeholder=\"Add context for the next person handling this conversation…\"></textarea><div class=\"internal-note-actions\"><span>Up to 10,000 characters</span><button type=\"submit\" class=\"internal-note-submit\">Add note</button></div></form>';\n scroll.appendChild(notesPanel);\n const reply=document.createElement(\"div\");reply.className=\"reply-box\";\n const last=messages[messages.length-1],replyTarget=last?address(last.from):\"sender\";\n reply.innerHTML='<button class=\"reply-collapsed\" id=\"expand-reply\" type=\"button\" '+(!last?'disabled':'')+'><span class=\"reply-collapsed-mark\" aria-hidden=\"true\">↩</span><span class=\"reply-collapsed-copy\"><strong>Reply to '+escapeHtml(replyTarget)+'</strong><small>Tap to write a response</small></span><span class=\"reply-collapsed-action\">Reply <b>↗</b></span></button><div class=\"reply-inner\" id=\"reply-inner\" hidden><div class=\"reply-topline\"><span>REPLY</span><span>From '+escapeHtml(currentInbox())+'</span><button type=\"button\" id=\"collapse-reply\" class=\"reply-collapse\" aria-label=\"Collapse reply composer\" title=\"Collapse reply composer\">×</button></div><div class=\"reply-to\">To <strong>'+escapeHtml(replyTarget)+'</strong></div><textarea id=\"reply-text\" placeholder=\"Write your reply…\"></textarea><div class=\"reply-actions\"><label class=\"reply-all-toggle\"><input type=\"checkbox\" id=\"reply-all\"> Reply to all</label><span class=\"hint\">Your reply stays in this conversation.</span><button class=\"send-btn\" id=\"send-reply\" '+(!last?'disabled':'')+'><span>Send reply</span><b>↗</b></button></div></div>';\n $(\"reader\").replaceChildren(head,scroll,reply);\n $(\"reader\").scrollTop=0;scroll.scrollTop=0;\n requestAnimationFrame(()=>{$(\"reader\").scrollTop=0;scroll.scrollTop=0;});\n const back=$(\"back-list\");if(back)back.addEventListener(\"click\",()=>$(\"layout\").classList.remove(\"show-reader\"));\n const expandReply=$(\"expand-reply\"),collapseReply=$(\"collapse-reply\"),replyInner=$(\"reply-inner\");\n if(expandReply)expandReply.addEventListener(\"click\",()=>{if(!replyInner)return;replyInner.hidden=false;expandReply.hidden=true;const field=$(\"reply-text\");if(field)field.focus();});\n if(collapseReply)collapseReply.addEventListener(\"click\",()=>{if(replyInner)replyInner.hidden=true;if(expandReply){expandReply.hidden=false;expandReply.focus();}});\n const markReadButton=$(\"mark-read\");markReadButton.querySelector(\"span\").textContent=t.read?\"Mark unread\":\"Mark read\";markReadButton.title=t.read?\"Mark unread\":\"Mark read\";markReadButton.setAttribute(\"aria-label\",markReadButton.title);$(\"restore-thread\").hidden=state.folder===\"inbox\"||state.folder===\"drafts\";markReadButton.addEventListener(\"click\",()=>threadAction({read:!t.read}));\n $(\"archive-thread\").addEventListener(\"click\",()=>threadAction({folder:\"archive\"}));\n $(\"spam-thread\").addEventListener(\"click\",()=>threadAction({folder:\"spam\"}));$(\"trash-thread\").addEventListener(\"click\",()=>threadAction({folder:\"trash\"}));$(\"restore-thread\").addEventListener(\"click\",()=>threadAction({folder:\"inbox\"}));\n $(\"send-reply\").addEventListener(\"click\",sendReply);$(\"labels-thread\").addEventListener(\"click\",()=>{document.querySelectorAll(\".reader-more[open]\").forEach(menu=>menu.removeAttribute(\"open\"));openLabelManager();});$(\"forward-thread\").addEventListener(\"click\",showForward);\n const noteForm=$(\"internal-note-form\");\n if(noteForm)noteForm.addEventListener(\"submit\",saveInternalNote);\n loadInternalNotes(state.selected);\n\n const mailState=d.mail_state||{};const starButton=$(\"star-thread\"),flagButton=$(\"flag-thread\"),pinButton=$(\"pin-thread\");\n starButton.setAttribute(\"aria-pressed\",String(!!mailState.starred));starButton.querySelector(\".metadata-glyph\").textContent=mailState.starred?\"★\":\"☆\";starButton.querySelector(\"span:last-child\").textContent=mailState.starred?\"Starred\":\"Star\";\n flagButton.setAttribute(\"aria-pressed\",String(mailState.flagStatus===\"flagged\"));flagButton.querySelector(\"span:last-child\").textContent=mailState.flagStatus===\"flagged\"?\"Flagged\":\"Flag\";\n pinButton.setAttribute(\"aria-pressed\",String(!!mailState.pinned));pinButton.querySelector(\"span:last-child\").textContent=mailState.pinned?\"Pinned\":\"Pin\";\n starButton.addEventListener(\"click\",()=>saveThreadState({starred:!mailState.starred}));\n flagButton.addEventListener(\"click\",()=>saveThreadState({flagStatus:mailState.flagStatus===\"flagged\"?\"none\":\"flagged\"}));\n pinButton.addEventListener(\"click\",()=>saveThreadState({pinned:!mailState.pinned}));\n document.querySelectorAll(\"[data-snooze-hours]\").forEach(button=>button.addEventListener(\"click\",()=>saveThreadState({snoozedUntil:new Date(Date.now()+Number(button.dataset.snoozeHours)*3600000).toISOString()})));\n document.querySelectorAll(\"[data-snooze]\").forEach(button=>button.addEventListener(\"click\",()=>saveThreadState({snoozedUntil:snoozePreset(button.dataset.snooze)})));\n const unsnooze=$(\"unsnooze-thread\");if(unsnooze){unsnooze.hidden=!mailState.snoozedUntil;unsnooze.addEventListener(\"click\",()=>saveThreadState({snoozedUntil:null}));}\n}\nasync function loadInternalNotes(threadId){\n const list=$(\"internal-note-list\");if(!list||!threadId)return;\n try{\n  const params=new URLSearchParams({inbox:state.inbox,threadId});\n  const result=await api(\"/thread-notes?\"+params.toString());\n  if(state.selected!==threadId||!$(\"internal-note-list\"))return;\n  const notes=Array.isArray(result.data)?result.data:[];\n  list.innerHTML=notes.length?notes.map(note=>'<article class=\"internal-note\"><div class=\"internal-note-meta\"><strong>'+escapeHtml(note.author_email||\"Sonalit operator\")+'</strong><time>'+escapeHtml(shortDate(note.created_at))+'</time><button type=\"button\" data-delete-note=\"'+escapeHtml(note.id)+'\" aria-label=\"Delete internal note\">Delete</button></div><p>'+escapeHtml(note.body)+'</p></article>').join(\"\"):'<p class=\"internal-notes-empty\">No internal notes on this conversation yet.</p>';\n  list.querySelectorAll(\"[data-delete-note]\").forEach(button=>button.addEventListener(\"click\",()=>deleteInternalNote(button.dataset.deleteNote,threadId)));\n }catch(error){if(state.selected===threadId&&$(\"internal-note-list\"))$(\"internal-note-list\").innerHTML='<p class=\"internal-notes-error\">Could not load internal notes. '+escapeHtml(error.message)+'</p>';}\n}\nasync function saveInternalNote(event){\n event.preventDefault();\n const field=$(\"internal-note-body\"),button=$(\"internal-note-form\")?.querySelector(\"button[type=submit]\");\n const body=field?field.value.trim():\"\";\n if(!body)return toast(\"Write an internal note first.\");\n if(!state.selected)return;\n const threadId=state.selected;if(button)button.disabled=true;\n try{\n  await api(\"/thread-notes\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId,body})});\n  field.value=\"\";await loadInternalNotes(threadId);toast(\"Internal note added.\");\n }catch(error){toast(\"Could not save note: \"+error.message);}\n finally{if(button)button.disabled=false;}\n}\nasync function deleteInternalNote(noteId,threadId){\n if(!noteId||!threadId)return;\n try{await api(\"/thread-note-delete\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,noteId})});await loadInternalNotes(threadId);toast(\"Internal note deleted.\");}\n catch(error){toast(\"Could not delete note: \"+error.message);}\n}\nfunction snoozePreset(kind){const date=new Date();if(kind===\"tomorrow\"){date.setDate(date.getDate()+1);date.setHours(9,0,0,0);}else{const days=(8-date.getDay())%7||7;date.setDate(date.getDate()+days);date.setHours(9,0,0,0);}return date.toISOString();}\nasync function saveThreadState(changes){\n if(!state.selected)return;\n try{const result=await api(\"/thread-state\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,...changes})});const saved=result.data||{};if(state.detail)state.detail.mail_state=saved;await loadThreads();renderDetail();const message=Object.prototype.hasOwnProperty.call(changes,\"snoozedUntil\")?(changes.snoozedUntil?\"Conversation snoozed.\":\"Snooze removed.\"):Object.prototype.hasOwnProperty.call(changes,\"starred\")?(changes.starred?\"Conversation starred.\":\"Star removed.\"):Object.prototype.hasOwnProperty.call(changes,\"flagStatus\")?(changes.flagStatus===\"flagged\"?\"Flagged for follow-up.\":\"Flag removed.\"):changes.pinned?\"Conversation pinned.\":\"Pin removed.\";toast(message);}\n catch(error){toast(\"Could not update conversation: \"+error.message);}\n}\nasync function threadAction(payload){\n try{await api(\"/thread-action\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,...payload})});toast(payload.folder?(payload.folder===\"inbox\"?\"Conversation restored to inbox\":\"Conversation moved to \"+payload.folder):(payload.read?\"Marked as read\":\"Marked as unread\"));state.selected=null;state.detail=null;await loadThreads();$(\"reader\").innerHTML='<div class=\"reader-failure success-state\"><div class=\"reader-kicker\">RECORD UPDATED</div><h2>Transmission moved.</h2><p>The channel ledger has been refreshed.</p></div>';}\n catch(e){toast(e.message);}\n}\nasync function sendReply(){\n const text=$(\"reply-text\").value.trim();if(!text)return toast(\"Write a reply first.\");\n const btn=$(\"send-reply\");btn.disabled=true;btn.textContent=\"Sending…\";\n try{const last=(state.detail.emails||[]).slice(-1)[0];await api(\"/reply\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,threadId:state.selected,emailId:last.id,text:text,replyAll:$(\"reply-all\")?$(\"reply-all\").checked:false})});toast(\"Reply sent from \"+currentInbox());state.detail=null;await openThread(state.selected);}\n catch(e){toast(\"Reply not sent: \"+e.message);btn.disabled=false;btn.textContent=\"Send reply ↗\";}\n}\nfunction splitAddresses(value){return String(value||\"\").split(\",\").map(v=>v.trim()).filter(Boolean);}\nasync function readComposeAttachments(){\n const files=Array.from($(\"compose-attachments\").files||[]);let total=0;for(const file of files)total+=file.size;\n if(files.length>10||total>18*1024*1024)throw new Error(\"Choose up to 10 files and keep the combined size under 18 MiB.\");\n return Promise.all(files.map(file=>new Promise((resolve,reject)=>{\n  const reader=new FileReader();reader.onerror=()=>reject(new Error(\"Could not read \"+file.name));\n  reader.onload=()=>{const parts=String(reader.result||\"\").split(\",\");if(parts.length<2)return reject(new Error(\"Could not encode \"+file.name));resolve({filename:file.name,content:parts[1],content_type:file.type||\"application/octet-stream\"});};\n  reader.readAsDataURL(file);\n })));\n}\nfunction updateComposeAttachmentLabel(){const files=Array.from($(\"compose-attachments\").files||[]);$(\"compose-attachment-meta\").textContent=files.length?files.map(f=>f.name).join(\" · \"):\"Up to 10 files · 18 MiB total\";}\nfunction draftAddressList(value){return Array.isArray(value)?value.map(v=>typeof v===\"string\"?v:(v&&(v.email||v.address))||\"\").filter(Boolean).join(\", \"):String(value||\"\");}\nfunction resetComposeMode(){state.editingDraftId=null;state.forwardContext=null;state.draftHasAttachments=false;$(\"compose-form\").reset();$(\"compose-attachment-meta\").textContent=\"Up to 10 files · 18 MiB total\";$(\"compose-heading\").textContent=\"COMPOSE MESSAGE\";$(\"compose-send\").textContent=\"Send message ↗\";$(\"save-draft\").hidden=false;$(\"discard-draft\").hidden=true;$(\"compose-body\").required=true;}\nfunction showCompose(){resetComposeMode();$(\"compose-modal\").classList.add(\"open\");$(\"compose-to\").focus();}\nasync function openDraft(id){\n try{const response=await api(\"/draft?inbox=\"+encodeURIComponent(state.inbox)+\"&id=\"+encodeURIComponent(id));const draft=response.data||response;resetComposeMode();state.editingDraftId=id;\n  state.draftHasAttachments=Array.isArray(draft.attachments)&&draft.attachments.length>0;$(\"compose-to\").value=draftAddressList(draft.to);$(\"compose-cc\").value=draftAddressList(draft.cc);$(\"compose-bcc\").value=draftAddressList(draft.bcc);$(\"compose-subject\").value=draft.subject||\"\";$(\"compose-body\").value=draft.text||draft.html||\"\";$(\"compose-attachment-meta\").textContent=\"Saved draft attachments are preserved; add new files in a new message.\";\n  $(\"compose-heading\").textContent=\"EDIT SAVED DRAFT\";$(\"save-draft\").textContent=\"UPDATE DRAFT\";$(\"discard-draft\").hidden=false;$(\"compose-modal\").classList.add(\"open\");$(\"compose-to\").focus();\n }catch(e){toast(\"Draft could not be opened: \"+e.message);}\n}\nasync function saveDraft(){\n const to=splitAddresses($(\"compose-to\").value),cc=splitAddresses($(\"compose-cc\").value),bcc=splitAddresses($(\"compose-bcc\").value);const subject=$(\"compose-subject\").value.trim(),text=$(\"compose-body\").value.trim();\n if(!to.length&&!cc.length&&!bcc.length&&!subject&&!text)return toast(\"Add a recipient, subject or message before saving.\");\n const button=$(\"save-draft\");button.disabled=true;\n try{const attachments=await readComposeAttachments();if(state.editingDraftId&&attachments.length)throw new Error(\"New files cannot be added while editing a saved draft. Existing draft attachments are preserved.\");const payload={inbox:state.inbox,draftId:state.editingDraftId,to:to,cc:cc,bcc:bcc,subject:subject,text:text};if(attachments.length)payload.attachments=attachments;const saved=await api(\"/drafts\",{method:\"POST\",body:JSON.stringify(payload)});state.editingDraftId=saved.id||state.editingDraftId;toast(\"Draft saved securely.\");hideCompose();state.folder=\"drafts\";state.filter=\"all\";await loadThreads();}\n catch(e){toast(\"Draft not saved: \"+e.message);}finally{button.disabled=false;}\n}\nasync function discardDraft(){\n if(!state.editingDraftId)return hideCompose();const button=$(\"discard-draft\");button.disabled=true;\n try{await api(\"/draft-delete\",{method:\"POST\",body:JSON.stringify({inbox:state.inbox,draftId:state.editingDraftId})});toast(\"Draft discarded.\");hideCompose();resetComposeMode();state.folder=\"drafts\";await loadThreads();}\n catch(e){toast(\"Draft not discarded: \"+e.message);}finally{button.disabled=false;}\n}\nfunction showForward(){\n const messages=state.detail&&state.detail.emails||[],last=messages[messages.length-1];if(!last||!last.id)return toast(\"This message cannot be forwarded yet.\");\n resetComposeMode();state.forwardContext={threadId:state.selected,emailId:last.id};const subject=state.detail.thread&&state.detail.thread.subject||\"\";$(\"compose-heading\").textContent=\"FORWARD MESSAGE\";$(\"compose-subject\").value=/^fwd:/i.test(subject)?subject:\"Fwd: \"+subject;$(\"compose-body\").required=false;$(\"save-draft\").hidden=true;$(\"compose-send\").textContent=\"Send forward ↗\";$(\"compose-modal\").classList.add(\"open\");$(\"compose-to\").focus();\n}\nfunction hideCompose(){ $(\"compose-modal\").classList.remove(\"open\");}\nasync function sendCompose(ev){\n ev.preventDefault();const to=splitAddresses($(\"compose-to\").value),cc=splitAddresses($(\"compose-cc\").value),bcc=splitAddresses($(\"compose-bcc\").value);\n const subject=$(\"compose-subject\").value.trim(),text=$(\"compose-body\").value.trim();if(!to.length||!subject||(!state.forwardContext&&!text))return toast(\"A recipient, subject and message are required.\");\n const btn=$(\"compose-send\");btn.disabled=true;btn.textContent=state.forwardContext?\"Sending forward…\":\"Sending…\";\n try{const attachments=await readComposeAttachments();if(state.editingDraftId&&attachments.length)throw new Error(\"New files cannot be added while editing a saved draft. Existing draft attachments are preserved.\");const payload={inbox:state.inbox,to:to,cc:cc,bcc:bcc,subject:subject,text:text};if(attachments.length)payload.attachments=attachments;\n  if(state.forwardContext){payload.threadId=state.forwardContext.threadId;payload.emailId=state.forwardContext.emailId;await api(\"/forward\",{method:\"POST\",body:JSON.stringify(payload)});toast(\"Forward sent from \"+currentInbox());}\n  else{payload.draftId=state.editingDraftId;await api(\"/compose\",{method:\"POST\",body:JSON.stringify(payload)});toast(\"Message sent from \"+currentInbox());}\n  hideCompose();$(\"compose-form\").reset();state.editingDraftId=null;state.forwardContext=null;state.draftHasAttachments=false;state.folder=\"sent\";state.filter=\"all\";await loadThreads();\n }catch(e){toast(\"Message not sent: \"+e.message);}\n finally{btn.disabled=false;btn.textContent=\"Send message ↗\";$(\"save-draft\").textContent=\"SAVE DRAFT\";$(\"compose-body\").required=true;$(\"compose-attachment-meta\").textContent=\"Up to 10 files · 18 MiB total\";}\n}\ndocument.querySelectorAll(\"[data-mailbox]\").forEach(b=>b.addEventListener(\"click\",()=>{state.inbox=b.dataset.mailbox;state.folder=\"inbox\";state.filter=\"all\";state.activeLabel=null;state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");$(\"reader\").innerHTML='<div class=\"reader-empty\"><div class=\"empty-mark\">✉</div><h2>Your communications, in focus.</h2><p>Select a conversation to read it.</p></div>';loadLabels();loadThreads();}));\n$(\"folder-disclosure\").addEventListener(\"click\",()=>setFolderDisclosure($(\"folder-disclosure\").getAttribute(\"aria-expanded\")!==\"true\"));document.querySelectorAll(\"[data-folder]\").forEach(b=>b.addEventListener(\"click\",()=>{state.folder=b.dataset.folder;state.activeLabel=null;state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");setFolderDisclosure(false,true);loadThreads();}));\n$(\"select-visible\").addEventListener(\"change\",event=>toggleVisibleSelection(event.target.checked));$(\"clear-selection\").addEventListener(\"click\",()=>{state.selectedThreads.clear();renderThreads();});$(\"bulk-toolbar\").addEventListener(\"click\",event=>{const button=event.target.closest(\"[data-bulk-action]\");if(!button)return;if(button.dataset.bulkAction===\"labels\")openBulkLabelManager();else runBulkAction(button.dataset.bulkAction);});\n$(\"bulk-label-add\").addEventListener(\"click\",()=>runBulkLabelAction(\"add\"));\n$(\"bulk-label-remove\").addEventListener(\"click\",()=>{if(window.confirm(\"Remove the selected labels from \"+state.selectedThreads.size+\" conversations?\"))runBulkLabelAction(\"remove\");});\ndocument.querySelectorAll(\"[data-filter]\").forEach(b=>b.addEventListener(\"click\",()=>{state.filter=b.dataset.filter;loadThreads();}));\ndocument.addEventListener(\"click\",event=>{const target=event.target&&event.target.closest?event.target.closest(\"[data-label-id]\"):null;if(!target)return;state.activeLabel=target.dataset.labelId||null;state.folder=\"inbox\";state.selected=null;state.detail=null;$(\"layout\").classList.remove(\"show-reader\");setFolderDisclosure(false,true);loadThreads();});\n$(\"manage-labels\").addEventListener(\"click\",openLabelManager);$(\"mobile-manage-labels\").addEventListener(\"click\",openLabelManager);$(\"close-labels\").addEventListener(\"click\",closeLabelManager);$(\"labels-modal\").addEventListener(\"click\",event=>{if(event.target===$(\"labels-modal\"))closeLabelManager();});$(\"create-label-form\").addEventListener(\"submit\",createInboxLabel);$(\"save-thread-labels\").addEventListener(\"click\",saveThreadLabels);\n$(\"density-toggle\").addEventListener(\"click\",()=>applyMailDensity(state.density===\"compact\"?\"comfortable\":\"compact\",true));$(\"open-command-palette\").addEventListener(\"click\",openCommandPalette);$(\"close-command-palette\").addEventListener(\"click\",closeCommandPalette);$(\"command-modal\").addEventListener(\"click\",event=>{if(event.target===$(\"command-modal\"))closeCommandPalette();});$(\"command-search\").addEventListener(\"input\",event=>renderCommandResults(event.target.value));$(\"command-results\").addEventListener(\"click\",event=>{const button=event.target&&event.target.closest?event.target.closest(\"[data-command]\"):null;if(button)runMailCommand(button.dataset.command);});$(\"command-search\").addEventListener(\"keydown\",event=>{if(event.key===\"ArrowDown\"){event.preventDefault();setCommandActive(state.commandActiveIndex+1);}else if(event.key===\"ArrowUp\"){event.preventDefault();setCommandActive(state.commandActiveIndex-1);}else if(event.key===\"Enter\"){event.preventDefault();const button=document.querySelectorAll(\"#command-results [data-command]\")[state.commandActiveIndex];if(button)runMailCommand(button.dataset.command);}});\n$(\"search-help-toggle\").addEventListener(\"click\",()=>{const panel=$(\"search-help-panel\"),open=panel.hidden;panel.hidden=!open;$(\"search-help-toggle\").setAttribute(\"aria-expanded\",String(open));});document.addEventListener(\"click\",event=>{if(!event.target.closest(\"#search-help-toggle\")&&!event.target.closest(\"#search-help-panel\")){$(\"search-help-panel\").hidden=true;$(\"search-help-toggle\").setAttribute(\"aria-expanded\",\"false\");}});\nlet searchTimer=null;$(\"search\").addEventListener(\"input\",e=>{state.search=e.target.value;if(searchTimer)clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadThreads(),280);});$(\"search\").addEventListener(\"keydown\",e=>{if(e.key===\"Enter\"){e.preventDefault();if(searchTimer)clearTimeout(searchTimer);loadThreads();}});\n$(\"refresh\").addEventListener(\"click\",()=>loadThreads());\n$(\"compose\").addEventListener(\"click\",showCompose);$(\"close-compose\").addEventListener(\"click\",hideCompose);$(\"compose-modal\").addEventListener(\"click\",e=>{if(e.target===$(\"compose-modal\"))hideCompose();});\n$(\"compose-form\").addEventListener(\"submit\",sendCompose);$(\"save-draft\").addEventListener(\"click\",saveDraft);$(\"discard-draft\").addEventListener(\"click\",discardDraft);$(\"compose-attachments\").addEventListener(\"change\",updateComposeAttachmentLabel);\napi(\"/health\").then(d=>{if(!d.configured){toast(\"Mail API key is not configured yet.\");$(\"status\").textContent=\"SETUP REQUIRED\";$(\"status\").style.color=\"#ffbd83\";}}).catch(e=>{toast(e.message);});\ndocument.addEventListener(\"keydown\",event=>{\n if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()===\"k\"){event.preventDefault();openCommandPalette();return;}\n if(event.altKey||event.ctrlKey||event.metaKey)return;\n const target=event.target,tag=target&&target.tagName?target.tagName.toLowerCase():\"\";\n if(event.key===\"Escape\"){if($(\"compose-modal\").classList.contains(\"open\")){hideCompose();return;}if($(\"notification-modal\").classList.contains(\"open\")){closeNotificationSettings();return;}if($(\"labels-modal\").classList.contains(\"open\")){closeLabelManager();return;}if($(\"command-modal\").classList.contains(\"open\")){closeCommandPalette();return;}if($(\"layout\").classList.contains(\"show-reader\")){$(\"layout\").classList.remove(\"show-reader\");return;}}\n if([\"input\",\"textarea\",\"select\"].includes(tag)||(target&&target.isContentEditable))return;\n const key=event.key.toLowerCase();\n if(key===\"/\"){event.preventDefault();$(\"search\").focus();}\n else if(key===\"c\"){event.preventDefault();showCompose();}\n else if(key===\"j\"||key===\"k\"){const index=state.threads.findIndex(t=>t.id===state.selected);const next=index<0?(key===\"j\"?0:state.threads.length-1):Math.max(0,Math.min(state.threads.length-1,index+(key===\"j\"?1:-1)));if(state.threads[next])openThread(state.threads[next].id);}\n else if(key===\"r\"&&state.selected){event.preventDefault();const expand=$(\"expand-reply\");if(expand&&!expand.hidden)expand.click();else{const field=$(\"reply-text\");if(field)field.focus();}}\n else if(key===\"a\"&&state.selected){threadAction({folder:\"archive\"});}\n else if(key===\"l\"&&state.selectedThreads.size){event.preventDefault();openBulkLabelManager();}\n else if(key===\"l\"&&state.selected){event.preventDefault();openLabelManager();}\n else if(key===\"f\"&&state.selected){event.preventDefault();showForward();}\n});\n\n\nconst mobileNavToggle=$(\"mobile-nav-toggle\"),navBackdrop=$(\"nav-backdrop\"),mailLayout=$(\"layout\");\nfunction closeMobileNav(){mailLayout.classList.remove(\"nav-open\");mobileNavToggle.setAttribute(\"aria-expanded\",\"false\");}\nmobileNavToggle.addEventListener(\"click\",()=>{const open=!mailLayout.classList.contains(\"nav-open\");mailLayout.classList.toggle(\"nav-open\",open);mobileNavToggle.setAttribute(\"aria-expanded\",String(open));});\nnavBackdrop.addEventListener(\"click\",closeMobileNav);\ndocument.querySelectorAll(\".nav-rail [data-mailbox],.nav-rail [data-folder],.nav-rail #manage-labels\").forEach(button=>button.addEventListener(\"click\",closeMobileNav));\n\n// A fresh mobile session must land on the conversation list, not an empty reader overlay.\nif(!state.selected){$(\"layout\").classList.remove(\"show-reader\");}\nloadLabels();\nloadThreads();\ninitMailDensity();\ninitNavCollapse();\ninitMailSplitter();\ninitNotificationControls();\n})();\n";
const HTML = `<!doctype html>
<html lang="en-GB">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Manrope:wght@400..800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet"><meta name="theme-color" content="#04070c"><meta name="color-scheme" content="dark"><title>Sonalit Mail</title><style>
:root{color-scheme:dark;--void:#050608;--black:#080b0e;--graphite:#0d1217;--panel:#11181f;--line:#25303a;--silver:#dce4eb;--muted:#8494a3;--ember:#ff8f2d;--green:#86d9b2}
*{box-sizing:border-box}html,body{height:100%;margin:0;background:var(--void);color:#eef3f8;font-family:Manrope,"SF Pro Display","Segoe UI",system-ui,sans-serif;font-synthesis:none;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}button,input,textarea{font:inherit}button{color:inherit;cursor:pointer}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid var(--ember);outline-offset:3px}
.app{height:100dvh;min-height:540px;display:flex;flex-direction:column;overflow:hidden;background:var(--void);isolation:isolate}
.command-bar{height:78px;flex:0 0 78px;display:grid;grid-template-columns:minmax(260px,330px) minmax(170px,1fr) auto;align-items:center;gap:32px;padding:0 30px;border-bottom:1px solid #26313a;background:#080b0e;position:relative;z-index:5}
.command-bar:after{content:"";position:absolute;left:0;bottom:-1px;width:27%;height:1px;background:linear-gradient(90deg,var(--ember),transparent);box-shadow:0 0 15px rgba(255,143,45,.35)}
.brand-lockup{display:flex;align-items:center;gap:12px}.brand-emblem{position:relative;width:58px;height:54px;flex:0 0 58px;display:grid;place-items:center}.brand-emblem:before{content:"";position:absolute;inset:3px;border:1px solid rgba(255,145,47,.36);border-right-color:transparent;border-radius:50%;transform:rotate(-28deg);animation:brandOrbit 22s linear infinite}.brand-emblem .sonalit-sigil{position:relative;width:56px;height:52px;z-index:1;object-fit:contain;mix-blend-mode:screen;filter:drop-shadow(0 3px 8px rgba(0,0,0,.6))}
.brand-copy{display:flex;flex-direction:column;gap:5px}.brand-name{font-size:14px;line-height:1;font-weight:900;letter-spacing:.2em;color:#f2f5f7;white-space:nowrap}.brand-name span{color:var(--ember);font-weight:500}.brand-meta{font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;color:#7d8e9d;letter-spacing:.18em;white-space:nowrap}
.command-context{display:flex;align-items:center;justify-content:center;gap:24px;min-width:0}.context-code{font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.15em;color:#647584;white-space:nowrap}.context-link{height:25px;width:1px;background:#2b3843}.session-state{display:flex;align-items:center;gap:9px;color:#9bb6a9;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.12em;white-space:nowrap}.session-state i{width:6px;height:6px;border-radius:50%;background:var(--green);box-shadow:0 0 0 4px rgba(134,217,178,.08),0 0 13px rgba(134,217,178,.6);animation:sessionBeat 2.8s ease-in-out infinite}
.command-actions{display:flex;align-items:center;gap:10px}.search-console{width:clamp(160px,20vw,260px);height:38px;display:flex;align-items:center;gap:10px;padding:0 12px;border:1px solid #29343d;background:#0c1116;transition:border-color .2s,background .2s}.search-console:focus-within{border-color:#9b673a;background:#10171d;box-shadow:inset 0 -1px var(--ember)}.search-console svg{width:15px;height:15px;flex:none;stroke:#8293a2;fill:none;stroke-width:1.6}.search-console input{min-width:0;width:100%;background:transparent;border:0;outline:0;color:#e6edf4;font-size:11px}.search-console input::placeholder{color:#657481}
.command-action{width:38px;height:38px;display:grid;place-items:center;border:1px solid #2b3741;background:#0c1116;color:#a9b7c3;transition:all .22s}.command-action svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:1.6}.command-action:hover{border-color:#9f6e42;color:#ffe1bd;transform:translateY(-1px)}
.compose-primary{height:40px;display:flex;align-items:center;gap:10px;padding:0 17px;border:1px solid #ffab62;background:linear-gradient(105deg,#ffbd7b,#ff8d36 76%,#df6e25);color:#1b1008;font-size:9px;font-weight:900;letter-spacing:.13em;box-shadow:0 4px 18px rgba(255,132,47,.14);transition:transform .2s,box-shadow .2s}.compose-primary .plus{font-size:19px;font-weight:400;line-height:1}.compose-primary:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(255,132,47,.26);filter:brightness(1.06)}
.console-grid{flex:1;min-height:0;display:grid;grid-template-columns:76px minmax(365px,420px) minmax(0,1fr);background:#07090b}
.nav-rail{display:flex;flex-direction:column;align-items:center;padding:17px 0 14px;border-right:1px solid var(--line);background:#090d11;position:relative;z-index:1}.rail-mark{width:49px;height:48px;display:grid;place-items:center;position:relative;margin-bottom:25px}.rail-mark:after{content:"";position:absolute;inset:0;border:1px solid rgba(255,146,48,.28);border-radius:50%;border-bottom-color:transparent;transform:rotate(35deg)}.rail-mark .sonalit-sigil{width:45px;height:44px;object-fit:contain;mix-blend-mode:screen;filter:drop-shadow(0 2px 7px rgba(0,0,0,.5))}
.rail-label{font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.2em;color:#536270;writing-mode:vertical-rl;transform:rotate(180deg);margin:0 0 14px}.rail-channels{display:flex;flex-direction:column;gap:7px;width:100%;align-items:center}.rail-channel{position:relative;width:50px;height:47px;border:1px solid transparent;background:transparent;color:#687887;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;transition:all .2s}.rail-channel span:first-child{font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.rail-channel span:last-child{font:8px Arial,sans-serif;font-weight:800;letter-spacing:.08em}.rail-channel:before{content:"";position:absolute;left:-13px;top:8px;bottom:8px;width:2px;background:transparent}.rail-channel.active{color:#fff0df;border-color:rgba(255,143,45,.25);background:linear-gradient(90deg,rgba(255,143,45,.11),rgba(255,143,45,.025))}.rail-channel.active:before{background:var(--ember);box-shadow:0 0 12px rgba(255,143,45,.65)}.rail-channel:hover{color:#ffc48c}.rail-divider{width:27px;height:1px;background:#2b3741;margin:22px 0 17px}.rail-folder{width:43px;height:38px;margin:2px 0;display:grid;place-items:center;border:1px solid transparent;background:transparent;color:#647380;transition:all .2s}.rail-folder svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.45;stroke-linecap:round;stroke-linejoin:round}.rail-folder.active{color:#ffba79;border-color:rgba(255,143,45,.2);background:rgba(255,143,45,.08)}.rail-folder:hover{color:#edf4f8;background:rgba(255,255,255,.04)}.rail-bottom{margin-top:auto;display:flex;flex-direction:column;align-items:center;gap:6px;color:#52616e;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.12em}.rail-bottom strong{font-size:7px;color:#81999d}.rail-access{width:7px;height:7px;border:1px solid var(--green);transform:rotate(45deg);box-shadow:0 0 10px rgba(134,217,178,.35)}
.message-workspace{min-height:0;display:flex;flex-direction:column;border-right:1px solid var(--line);background:#0b1015;position:relative;z-index:2}.workspace-heading{padding:25px 24px 18px;border-bottom:1px solid #202a32;position:relative}.workspace-heading:before{content:"";position:absolute;top:0;left:24px;width:34px;height:2px;background:var(--ember)}.eyebrow,.workspace-code{font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.18em;color:#758796;text-transform:uppercase}.workspace-title-row{display:flex;align-items:flex-end;justify-content:space-between;gap:15px;margin-top:9px}.workspace-heading h1{margin:0;font-size:27px;line-height:1;font-weight:800;letter-spacing:-.055em;color:#f2f5f7}.workspace-subtitle{margin-top:8px;color:#8898a5;font:10px "IBM Plex Mono",ui-monospace,Consolas,monospace}.workspace-stat{display:flex;flex-direction:column;align-items:flex-end;gap:5px}.workspace-stat span{font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;color:#677887;letter-spacing:.16em}.workspace-stat strong{font-size:16px;color:#e6edf2}
.mailbox-selector{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #202a32}.mailbox-select{min-width:0;min-height:67px;display:flex;align-items:center;gap:10px;padding:10px 14px;border:0;border-right:1px solid #202a32;background:#0c1116;text-align:left;position:relative;transition:background .2s}.mailbox-select:last-child{border-right:0}.mailbox-select:after{content:"";position:absolute;left:0;bottom:-1px;width:0;height:2px;background:var(--ember);transition:width .3s}.mailbox-select.active{background:linear-gradient(180deg,rgba(255,143,45,.09),rgba(255,143,45,.015))}.mailbox-select.active:after{width:100%}.mailbox-code{width:25px;height:25px;flex:none;display:grid;place-items:center;border:1px solid #43505b;color:#879aa8;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.mailbox-select.active .mailbox-code{border-color:#bf7d45;color:#ffb777}.mailbox-text{min-width:0;display:flex;flex-direction:column;gap:5px}.mailbox-text strong{font-size:9px;letter-spacing:.11em;color:#d9e1e8}.mailbox-text small{font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;color:#6f8290;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mailbox-count{margin-left:auto;color:#ffb777;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace}
.folder-strip{display:flex;align-items:center;gap:3px;padding:12px 15px 10px;border-bottom:1px solid #1d2830;overflow-x:auto;scrollbar-width:none}.folder-strip::-webkit-scrollbar{display:none}.folder-tab{height:30px;display:flex;align-items:center;gap:7px;flex:none;padding:0 9px;border:1px solid transparent;background:transparent;color:#728391;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.1em;transition:all .2s}.folder-tab svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:1.5}.folder-tab.active{color:#f6c18e;border-color:rgba(255,143,45,.2);background:rgba(255,143,45,.06)}.folder-tab:hover{color:#eff4f8}.filter-switch{display:flex;gap:0;margin-left:auto;padding-left:9px;border-left:1px solid #29353f;flex:none}.filter-tab{height:24px;padding:0 7px;border:0;background:transparent;color:#5f707f;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.12em}.filter-tab.active{color:#e4edf3}
.list-caption{height:37px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 22px;color:#586a78;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.16em;border-bottom:1px solid #1c2730}.list-caption span:last-child{color:#8a755f}.thread-list{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;padding:5px 0 18px;scrollbar-width:thin;scrollbar-color:#33414c transparent}.thread-list::-webkit-scrollbar,.message-scroll::-webkit-scrollbar{width:5px}.thread-list::-webkit-scrollbar-thumb,.message-scroll::-webkit-scrollbar-thumb{background:#33414c}
.thread{width:100%;min-height:112px;display:grid;grid-template-columns:28px 8px minmax(0,1fr) 16px;align-items:stretch;gap:9px;padding:15px 15px 13px;border:0;border-bottom:1px solid #202931;background:transparent;text-align:left;position:relative;overflow:hidden;transition:background .2s}.thread:after{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:transparent;transform:scaleY(.18);transition:transform .24s,background .24s}.thread:hover{background:linear-gradient(90deg,rgba(150,174,193,.055),rgba(150,174,193,.012))}.thread:hover:after{transform:scaleY(1);background:#8fa9bb}.thread.selected{background:linear-gradient(90deg,rgba(255,143,45,.1),rgba(255,143,45,.018))}.thread.selected:after{transform:scaleY(1);background:var(--ember);box-shadow:0 0 17px rgba(255,143,45,.45)}.thread-index{padding-top:2px;color:#52616e;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.thread-signal{position:relative;display:flex;justify-content:center;padding-top:3px}.thread-signal:before{content:"";position:absolute;top:0;bottom:-15px;width:1px;background:#27323b}.thread-signal i{position:relative;z-index:1;width:5px;height:5px;flex:none;border-radius:50%;background:#61717e;box-shadow:0 0 0 3px #0b1015}.thread.unread .thread-signal i{background:var(--ember);box-shadow:0 0 0 3px #0b1015,0 0 12px rgba(255,143,45,.7);animation:unreadSignal 2.7s ease-in-out infinite}.thread-main{display:flex;flex-direction:column;min-width:0;gap:6px;animation:threadArrive .42s both;animation-delay:var(--thread-delay,0ms)}.thread-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0}.thread-sender{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#dce5ec;font-size:11px;font-weight:750}.thread-date{flex:none;color:#778795;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.thread-subject{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f0f3f6;font-size:12px;font-weight:700}.thread-preview{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#7e8d9a;font-size:9px;line-height:1.4}.thread-bottom{display:flex;align-items:center;gap:6px;margin-top:3px;min-height:12px}.thread-unread,.thread-read,.thread-tag{font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.1em}.thread-unread{color:#ffb579}.thread-read{color:#536774}.thread-tag{padding:2px 5px;border:1px solid #34414b;color:#8b9aa6}.thread-tag.draft-tag{border-color:rgba(255,143,45,.24);color:#ffb579}.thread-open{align-self:center;color:#516270;font-size:12px;transition:transform .2s,color .2s}.thread:hover .thread-open,.thread.selected .thread-open{transform:translate(2px,-2px);color:var(--ember)}
.stream-empty{padding:52px 27px;text-align:center;color:#70818e}.empty-glyph{width:36px;height:36px;margin:0 auto 16px;display:grid;place-items:center;border:1px solid #3c4851;color:#ffad6a;font:18px "IBM Plex Mono",ui-monospace,Consolas,monospace}.stream-empty-title{color:#bcc7d0;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.17em}.stream-empty p{font-size:10px;line-height:1.7;color:#667581}.list-loading,.reader-loading{display:flex;align-items:center;justify-content:center;gap:12px;min-height:150px;color:#8696a3;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.17em}.list-loading i,.reader-loading i{width:7px;height:7px;border-radius:50%;background:var(--ember);box-shadow:0 0 13px rgba(255,143,45,.7);animation:sessionBeat 1.3s infinite}
.reader{min-width:0;min-height:0;display:flex;flex-direction:column;position:relative;overflow:hidden;background:#080c10}.reader:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.32;background-image:linear-gradient(rgba(164,190,208,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(164,190,208,.035) 1px,transparent 1px);background-size:48px 48px;mask-image:radial-gradient(ellipse at 52% 44%,#000,transparent 78%)}.reader:after{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,143,45,.52),rgba(151,190,213,.24),transparent);opacity:.65}
.reader-empty{position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center;animation:readerEnter .8s both}.reader-hud{width:min(100%,510px);height:300px;position:relative;display:grid;place-items:center;isolation:isolate}.reader-hud:before{content:"";position:absolute;inset:9% 15%;border:1px solid rgba(255,143,45,.15);border-radius:50%;transform:rotate(-18deg);animation:orbitTrack 32s linear infinite}.reader-hud:after{content:"";position:absolute;inset:1% 20%;border-top:1px solid rgba(168,194,210,.25);border-bottom:1px solid rgba(168,194,210,.11);border-radius:50%;transform:rotate(52deg);animation:orbitTrack 42s linear infinite reverse}.hud-code,.hud-coordinate{position:absolute;top:20px;color:#687986;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.13em}.hud-code{left:22px}.hud-coordinate{right:20px;color:#907552}.hud-baseline{position:absolute;left:17%;right:17%;bottom:31px;height:1px;background:linear-gradient(90deg,transparent,#394a56,transparent)}.hud-baseline:after{content:"";position:absolute;top:-2px;left:0;width:26px;height:4px;background:var(--ember);box-shadow:0 0 16px rgba(255,143,45,.65);animation:signalTransit 5.6s cubic-bezier(.42,0,.58,1) infinite}.hero-mark{position:relative;z-index:2;width:clamp(205px,26vw,300px);height:auto;max-height:260px;object-fit:contain;mix-blend-mode:screen;filter:drop-shadow(0 12px 22px rgba(0,0,0,.65));animation:markArrive 1.1s cubic-bezier(.2,.8,.2,1) both}.hero-beam{position:absolute;z-index:3;left:22%;right:22%;top:50%;height:1px;background:linear-gradient(90deg,transparent,transparent,rgba(255,198,131,.72),transparent,transparent);animation:beamSweep 6.8s ease-in-out infinite}
.reader-wordmark{margin-top:-5px;color:#edf2f6;font-size:22px;font-weight:900;letter-spacing:.34em;text-indent:.34em}.reader-wordmark span{color:var(--ember);font-size:12px;letter-spacing:.45em;margin-left:9px}.reader-tagline{margin-top:12px;color:#91a2af;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.18em}.empty-content{margin-top:36px;max-width:400px}.empty-content h2{margin:10px 0 8px;font-size:18px;font-weight:650;letter-spacing:-.035em;color:#dfe7ec}.empty-content p{margin:0;color:#758694;font-size:10px;line-height:1.8}.reader-footer{position:absolute;bottom:20px;left:28px;right:28px;display:flex;justify-content:space-between;gap:15px;color:#51616e;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.14em}.reader-footer span:first-child{display:flex;align-items:center;gap:8px}.reader-footer i{width:5px;height:5px;border-radius:50%;background:var(--green);box-shadow:0 0 10px rgba(134,217,178,.5)}
.reader-failure{position:relative;z-index:1;margin:auto;max-width:420px;padding:40px;text-align:left;border-left:2px solid var(--ember);background:linear-gradient(90deg,rgba(255,143,45,.07),transparent)}.reader-failure h2{font-size:22px;letter-spacing:-.04em}.reader-failure p{color:#81919f;font-size:11px;line-height:1.7}.reader-failure.success-state{border-left-color:var(--green)}
.reader-head{position:relative;z-index:2;flex:none;padding:23px 32px 19px;border-bottom:1px solid #29333c;background:linear-gradient(90deg,#0c1217,#0a0f13)}.reader-toolbar{display:flex;align-items:center;gap:18px;margin-bottom:20px}.reader-back{display:flex;align-items:center;gap:8px;height:27px;padding:0 9px;border:1px solid #35414a;background:#0b1116;color:#9cafbb;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.13em}.reader-back span{font-size:13px;color:var(--ember)}.reader-path{display:flex;align-items:center;gap:8px;color:#697987;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.15em}.reader-path i{width:5px;height:5px;border-radius:50%;background:var(--ember);box-shadow:0 0 9px rgba(255,143,45,.55)}.reader-tools{display:flex;gap:6px;margin-left:auto}.reader-action{width:30px;height:27px;border:1px solid #34414b;background:#0c1217;color:#8e9eaa;font-size:11px;transition:all .2s}.reader-action:hover{border-color:#a66c3d;color:#ffc28a;background:#1a1d1f}.reader-title-wrap{min-width:0}.reader-kicker{color:#7b8d9a;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.15em}.reader-subject{margin:9px 0 8px;color:#f0f4f7;font-size:clamp(18px,2.2vw,27px);line-height:1.16;letter-spacing:-.045em;font-weight:730;overflow-wrap:anywhere}.reader-from{color:#8fa0ad;font-size:10px;line-height:1.6;overflow-wrap:anywhere}.reader-from span{color:var(--ember);padding:0 5px}
.message-scroll{position:relative;z-index:1;flex:1;min-height:0;overflow:auto;padding:24px 32px 16px;scrollbar-width:thin;scrollbar-color:#33414c transparent}.message{position:relative;max-width:880px;margin:0 0 19px;padding:0 0 16px;border-bottom:1px solid #29343e;background:transparent;animation:threadArrive .45s both}.message-index{display:flex;justify-content:space-between;margin:0 0 13px;color:#617380;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.15em}.message-index b{color:#bf8a5a;font-weight:500}.message-head{display:flex;align-items:center;gap:12px;padding:0 0 13px;border:0}.avatar{width:31px;height:31px;display:grid;place-items:center;flex:none;border:1px solid #61717e;background:#121b23;color:#e4edf3;font:10px "IBM Plex Mono",ui-monospace,Consolas,monospace}.message-ident{min-width:0;display:flex;flex-direction:column;gap:4px}.message-name{color:#e8eef3;font-size:11px;font-weight:750}.message-address{color:#758592;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;overflow-wrap:anywhere}.message-address span{padding:0 5px;color:var(--ember)}.message-time{margin-left:auto;align-self:flex-start;flex:none;color:#71818d;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.message-body{padding:12px 0 7px 43px;color:#d9e2e8;font-size:12px;line-height:1.75;min-width:0}.message-body iframe{width:100%;min-height:220px;border:1px solid #d8dfe5;background:#fff}.message-body pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.8 Arial,sans-serif;color:#dce5eb}
.reply-box{position:relative;z-index:3;flex:none;padding:14px 32px 22px;border-top:1px solid #27323b;background:#0a0f13}.reply-inner{max-width:880px;margin:0 auto;padding:14px;border:1px solid #303c46;background:#0c1319}.reply-topline{display:flex;justify-content:space-between;gap:10px;color:#8596a3;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.14em}.reply-topline span:last-child{color:#b08a68}.reply-to{margin-top:11px;color:#758593;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.reply-to strong{color:#e4ebf0;font-weight:600}.reply-box textarea{display:block;width:100%;min-height:66px;resize:vertical;margin:8px 0 10px;padding:12px 0;border:0;border-top:1px solid #27333d;background:transparent;color:#eef4f7;outline:0;font-size:12px;line-height:1.6}.reply-box textarea:focus{border-color:#9d6739}.reply-box textarea::placeholder{color:#536472}.reply-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}.hint{color:#657481;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace}.send-btn{height:33px;display:flex;align-items:center;gap:17px;padding:0 12px;border:1px solid #ffac66;background:linear-gradient(105deg,#ffbb76,#ff8a32);color:#231409;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;font-weight:900;letter-spacing:.11em}.send-btn b{font-size:14px;font-weight:400}.send-btn:disabled{opacity:.4;cursor:not-allowed}
.modal-backdrop{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(1,3,5,.88);backdrop-filter:blur(10px)}.modal-backdrop.open{display:flex;animation:fadeLayer .2s both}.modal{width:min(100%,600px);border:1px solid #596875;background:#0c1218;box-shadow:0 28px 100px rgba(0,0,0,.65);animation:readerEnter .32s both}.modal-head{height:59px;display:flex;align-items:center;justify-content:space-between;padding:0 20px;border-bottom:1px solid #2b3740}.modal-head>div{display:flex;flex-direction:column;gap:5px}.modal-head strong{color:#e5edf2;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.16em}.compose{display:flex;flex-direction:column;gap:13px;padding:22px}.compose-label{display:flex;flex-direction:column;gap:6px;color:#8394a1;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.13em}.compose input,.compose textarea{width:100%;min-height:42px;padding:11px 12px;border:1px solid #303c46;background:#080e13;color:#edf2f6;outline:0;font:12px Manrope,"Segoe UI",system-ui,sans-serif;letter-spacing:0}.compose input:focus,.compose textarea:focus{border-color:#a16b40}.compose textarea{min-height:170px;resize:vertical;line-height:1.7}.compose input::placeholder,.compose textarea::placeholder{color:#647582}.compose-foot{display:flex;align-items:center;justify-content:space-between;gap:12px}.toast{position:fixed;z-index:40;bottom:22px;left:50%;transform:translateX(-50%);padding:12px 16px;border:1px solid #53616b;background:#111820;color:#e6edf2;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;box-shadow:0 12px 40px rgba(0,0,0,.4)}.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@keyframes brandOrbit{to{transform:rotate(332deg)}}@keyframes sessionBeat{0%,100%{opacity:.55;transform:scale(.85)}50%{opacity:1;transform:scale(1.2)}}@keyframes unreadSignal{0%,100%{box-shadow:0 0 0 3px #0b1015,0 0 4px rgba(255,143,45,.3)}50%{box-shadow:0 0 0 5px #0b1015,0 0 14px rgba(255,143,45,.85)}}@keyframes threadArrive{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}@keyframes readerEnter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}@keyframes markArrive{0%{opacity:0;transform:translateY(15px) scale(.94);filter:blur(3px)}55%{opacity:1;filter:blur(0)}100%{transform:translateY(0) scale(1)}}@keyframes orbitTrack{to{transform:rotate(342deg)}}@keyframes signalTransit{0%{transform:translateX(0);opacity:0}15%{opacity:1}82%{opacity:1}100%{transform:translateX(calc(100% - 26px));opacity:0}}@keyframes beamSweep{0%,20%{transform:translateX(-70%);opacity:0}42%{opacity:.8}68%,100%{transform:translateX(70%);opacity:0}}@keyframes fadeLayer{from{opacity:0}to{opacity:1}}

/* Navigation ownership: one folder and mailbox navigation per viewport. */
.rail-brand{width:100%;justify-content:center;gap:0;padding:0}
.rail-brand>div:nth-child(2){display:none}
.rail-brand-mark{width:46px;height:46px}
.rail-brand-mark .sonalit-sigil{width:43px;height:43px}
@media(min-width:641px){
  .mailbox-selector,.folder-strip{display:none}
}
@media(max-width:1160px){.command-bar{grid-template-columns:255px 1fr auto;gap:16px;padding:0 18px}.command-context{gap:12px}.console-grid{grid-template-columns:66px minmax(335px,390px) minmax(0,1fr)}.workspace-heading{padding:22px 19px 16px}.mailbox-select{padding:9px 10px}.message-scroll,.reader-head{padding-left:23px;padding-right:23px}}
@media(max-width:840px){.command-context{display:none}.command-bar{grid-template-columns:minmax(180px,1fr) auto}.console-grid{grid-template-columns:58px minmax(310px,40vw) minmax(0,1fr)}.nav-rail{padding-top:12px}.rail-mark{width:42px;height:42px}.rail-mark .sonalit-sigil{width:39px;height:38px}.workspace-heading h1{font-size:24px}.mailbox-text small{font-size:7px}.thread{padding-left:11px;padding-right:11px;grid-template-columns:22px 7px minmax(0,1fr) 11px}.reader-hud{height:265px}}
@media(max-width:640px){.app{min-height:0}.command-bar{height:63px;flex-basis:63px;padding:0 11px;grid-template-columns:minmax(0,1fr) auto;gap:8px}.brand-emblem{width:43px;height:43px;flex-basis:43px}.brand-emblem .sonalit-sigil{width:42px;height:40px}.brand-name{font-size:11px;letter-spacing:.16em}.brand-meta{font-size:7px;letter-spacing:.12em}.command-actions{gap:6px}.search-console{width:38px;height:35px;padding:0;justify-content:center;border:0;background:transparent}.search-console:focus-within{width:min(42vw,180px);padding:0 8px;border:1px solid #9b673a}.search-console svg{width:17px;height:17px}.search-console input{display:none}.search-console:focus-within input{display:block}.command-action{width:34px;height:35px}.compose-primary{height:35px;width:36px;justify-content:center;padding:0}.compose-primary .compose-label{display:none}.compose-primary .plus{font-size:20px}.console-grid{display:block;position:relative;overflow:hidden}.nav-rail{display:none}.message-workspace{position:absolute;inset:0;border:0;width:100%;height:100%}.workspace-heading{padding:16px 15px 12px}.workspace-heading:before{left:15px}.workspace-heading h1{font-size:23px}.workspace-subtitle{font-size:8px;margin-top:6px}.workspace-stat span{font-size:6px}.workspace-stat strong{font-size:14px}.mailbox-select{min-height:58px;padding:8px 10px;gap:7px}.mailbox-code{width:21px;height:21px;font-size:7px}.mailbox-text strong{font-size:8px}.mailbox-text small{font-size:7px}.folder-strip{padding:8px}.folder-tab{height:29px;padding:0 7px;font-size:7px;gap:5px}.filter-switch{padding-left:6px}.filter-tab{padding:0 5px;font-size:6px}.list-caption{height:31px;padding:0 14px;font-size:6px}.thread{min-height:103px;padding:12px 10px;grid-template-columns:21px 6px minmax(0,1fr) 10px;gap:7px}.thread-sender{font-size:10px}.thread-date{font-size:7px}.thread-subject{font-size:11px}.thread-preview{font-size:8px}.thread-index{font-size:7px}.reader{display:none;position:absolute;inset:0;width:100%;height:100%;z-index:8}.console-grid.show-reader .message-workspace{display:none}.console-grid.show-reader .reader{display:flex}.reader-empty{padding:18px}.reader-hud{height:230px;width:100%}.hero-mark{width:210px;max-height:200px}.reader-wordmark{font-size:18px;letter-spacing:.27em}.reader-wordmark span{font-size:10px}.reader-tagline{font-size:7px;letter-spacing:.12em}.empty-content{margin-top:26px}.empty-content h2{font-size:16px}.reader-footer{bottom:12px;left:13px;right:13px;font-size:6px}.reader-head{padding:14px 13px}.reader-toolbar{gap:7px;margin-bottom:14px}.reader-path{font-size:6px;letter-spacing:.08em}.reader-back{height:25px;font-size:7px;padding:0 6px}.reader-action{height:25px;width:27px}.reader-subject{font-size:19px}.message-scroll{padding:15px 14px}.message-body{padding-left:0;font-size:11px}.reply-box{padding:10px 9px calc(10px + env(safe-area-inset-bottom))}.reply-inner{padding:11px}.reply-box textarea{min-height:68px}.modal-backdrop{padding:8px}.modal{width:100%}.compose{padding:15px}.compose textarea{min-height:140px}.compose-foot .hint{max-width:45%;line-height:1.5}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}

.notification-trigger{position:relative}
.notification-unread{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;place-items:center;border:1px solid #080b0e;border-radius:9px;background:#ff913e;color:#1b1008;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;font-weight:900;box-shadow:0 0 12px rgba(255,143,45,.25)}
.notification-modal{max-width:560px}
.notification-content{padding:22px}
.notification-intro{display:flex;align-items:center;gap:13px;padding:13px 14px;margin-bottom:16px;border:1px solid rgba(255,143,45,.18);background:linear-gradient(100deg,rgba(255,143,45,.075),rgba(255,255,255,.012))}
.notification-orbit{width:34px;height:34px;flex:none;display:grid;place-items:center;border:1px solid rgba(255,143,45,.42);border-radius:50%;color:#ffb16d;font-size:17px;box-shadow:inset 0 0 12px rgba(255,143,45,.08)}
.notification-intro strong{display:block;color:#eef3f6;font-size:12px;letter-spacing:.01em}
.notification-intro p{margin:5px 0 0;color:#81919e;font-size:10px;line-height:1.55}
.notification-master{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:13px 2px;border-bottom:1px solid #29343d;cursor:pointer}
.notification-master>span{display:flex;flex-direction:column;gap:5px}
.notification-master strong{color:#e7edf2;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.13em}
.notification-master small{color:#788995;font-size:10px;line-height:1.5}
.notification-master input{position:absolute;opacity:0;pointer-events:none}
.notification-master i{width:39px;height:22px;flex:none;border:1px solid #45535f;border-radius:15px;background:#111820;position:relative;transition:all .2s}
.notification-master i:after{content:"";position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:#85939e;transition:transform .2s,background .2s}
.notification-master input:checked+i{border-color:#b97942;background:rgba(255,143,45,.17)}
.notification-master input:checked+i:after{transform:translateX(17px);background:#ffb16e;box-shadow:0 0 10px rgba(255,143,45,.5)}
.notification-channel-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:13px;min-height:76px;padding:12px 2px;border-bottom:1px solid #26313a}
.notification-channel-copy{display:flex;flex-direction:column;gap:5px;min-width:0}
.notification-channel-index{color:#e9a36b;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.15em}
.notification-channel-index.support-index{color:#9ac5df}
.notification-channel-copy strong{color:#e7edf2;font-size:11px;letter-spacing:.06em}
.notification-channel-copy small{color:#718391;font-size:9px}
.notification-check{width:22px;height:22px;display:grid;place-items:center;cursor:pointer}
.notification-check input{position:absolute;opacity:0;pointer-events:none}
.notification-check span{width:16px;height:16px;border:1px solid #52616d;background:#10171e;position:relative}
.notification-check input:checked+span{border-color:#d28a4e;background:rgba(255,143,45,.13)}
.notification-check input:checked+span:after{content:"";position:absolute;left:4px;top:1px;width:5px;height:9px;border:solid #ffb477;border-width:0 2px 2px 0;transform:rotate(45deg)}
.tone-test{height:29px;padding:0 9px;border:1px solid #3b4954;background:#10171d;color:#b2c0ca;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.11em;white-space:nowrap;transition:all .2s}
.tone-test:hover{border-color:#b97d4b;color:#ffc48f;background:#1a1c1d}
.sound-master{border-bottom:0;border-top:1px solid #26313a;margin-top:3px}
.notification-status{margin-top:14px;padding:9px 11px;border:1px solid #2b3943;background:#0a1117;color:#9db3a4;font:7px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.12em}
.notification-footnote{margin:11px 0 0;color:#687986;font-size:9px;line-height:1.7}
@media(max-width:640px){.notification-content{padding:15px}.notification-channel-row{grid-template-columns:minmax(0,1fr) auto;gap:8px}.tone-test{grid-column:1/-1;justify-self:start}.notification-intro{padding:11px}.notification-footnote{font-size:8px}}
.list-more{display:flex;justify-content:center;padding:16px 14px 22px;border-bottom:1px solid #202931}
.list-more button{min-height:38px;padding:0 17px;border:1px solid #35434e;background:linear-gradient(105deg,#111a21,#0b1116);color:#c5d1da;font:800 8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.14em}
.list-more button:disabled{opacity:.56;cursor:wait}
.reply-all-toggle{display:inline-flex;align-items:center;gap:7px;color:#9aaab6;font:800 8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.1em;white-space:nowrap}
.reply-all-toggle input{accent-color:var(--ember);width:14px;height:14px;margin:0}
@media(max-width:640px){.list-caption{font-size:7px}.folder-tab{font-size:8px}.filter-tab{font-size:7px}.mailbox-text strong{font-size:9px}.mailbox-text small{font-size:8px}.thread-index{font-size:8px}.thread-date{font-size:8px}.thread-preview{font-size:9px}.reader-path{font-size:7px}.reader-back{font-size:8px}.reader-footer{font-size:7px}.reply-all-toggle{font-size:7px}.list-more button{font-size:8px;width:100%}.reply-actions{flex-wrap:wrap}}
.compose-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}.compose-secondary{min-height:34px;padding:0 11px;border:1px solid #394752;background:#10171d;color:#afbdc7;font:800 8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.12em}.compose-secondary:hover{border-color:#9b704b;color:#ffe0c5}.compose-secondary[hidden]{display:none}.compose-foot{gap:14px;flex-wrap:wrap}@media(max-width:640px){.compose-controls{width:100%;justify-content:stretch}.compose-controls button{flex:1}.compose-foot>.hint{width:100%}}
.attachment-strip{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 2px 38px}
.attachment-link{display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:9px 12px;border:1px solid #34424e;background:#0d141a;color:#c8d4de;text-decoration:none;font:700 10px "IBM Plex Mono",ui-monospace,Consolas,monospace;overflow-wrap:anywhere}
.attachment-link:before{content:"↧";color:var(--ember);font-size:14px}
.attachment-link:hover{border-color:#a87549;color:#ffe1c3}
@media(max-width:640px){.attachment-strip{margin-left:0}.attachment-link{font-size:9px}}
.compose input[type=file]{min-height:38px;padding:8px;border:1px dashed #35434e;background:#0b1116;color:#aebbc5;font-size:11px}.attachment-note{display:block;color:#7f919f;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.05em;margin-top:6px}

/* SONALIT MAIL · WORKSPACE REFINEMENT */
:root{
  color-scheme:dark;
  --void:#0b1015;--black:#10171e;--graphite:#151e26;--panel:#18232d;
  --line:#283743;--silver:#e9eff3;--muted:#94a4b0;--ember:#f2a15d;--green:#73d6aa;
  --paper:#f1f4f2;--paper-deep:#e9eeeb;--paper-line:#d8e0dc;--ink:#1b272e;--ink-muted:#687780;
}
html,body{background:var(--void);color:var(--silver);font-family:Manrope,"SF Pro Display","Segoe UI",system-ui,sans-serif}
button,input,textarea{font-family:inherit}
.app{background:var(--void)}
.command-bar{
  height:70px;flex-basis:70px;grid-template-columns:minmax(235px,285px) minmax(140px,1fr) auto;
  gap:22px;padding:0 24px;background:#0d1319;border-bottom:1px solid #26343f;
}
.command-bar:after{width:210px;height:2px;background:linear-gradient(90deg,var(--ember),rgba(242,161,93,0));box-shadow:none}
.brand-lockup{gap:10px}
.brand-emblem{width:44px;height:44px;flex-basis:44px}
.brand-emblem:before{inset:1px;border-color:rgba(242,161,93,.25);animation:none}
.brand-emblem .sonalit-sigil{width:43px;height:42px}
.brand-name{font-size:14px;letter-spacing:.16em}
.brand-meta{font:9px/1.2 "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.1em;color:#899aa6}
.command-context{justify-content:flex-start;gap:12px}
.context-code{font-size:9px;letter-spacing:.12em;color:#8fa0ac}
.context-link{height:20px;background:#34424d}
.session-state{
  gap:8px;padding:7px 10px;border:1px solid #2b403b;border-radius:7px;
  background:#111c1b;color:#a6d7c0;font:9px/1 "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.07em
}
.session-state i{width:7px;height:7px;box-shadow:0 0 0 3px rgba(115,214,170,.08),0 0 9px rgba(115,214,170,.38)}
.command-actions{gap:8px}
.search-console{
  width:clamp(190px,25vw,330px);height:40px;padding:0 13px;border:1px solid #34434f;
  border-radius:9px;background:#131c24;gap:11px
}
.search-console:focus-within{border-color:#d28d53;background:#17222b;box-shadow:0 0 0 3px rgba(242,161,93,.1)}
.search-console svg{width:16px;height:16px}
.search-console input{font-size:12px;color:#f1f5f7}
.search-console input::placeholder{color:#81919d}
.command-action{
  width:40px;height:40px;border:1px solid #34434f;border-radius:9px;
  background:#131c24;color:#bbc7ce
}
.command-action svg{width:17px;height:17px}
.command-action:hover{border-color:#ad7b50;color:#ffd6ad;background:#1b2730;transform:none}
.compose-primary{
  height:40px;padding:0 16px;border:1px solid #ffbf86;border-radius:9px;
  background:linear-gradient(135deg,#ffc18c,#f19a4d 75%,#de8137);
  color:#26170b;font-size:10px;font-weight:850;letter-spacing:.07em;
  box-shadow:0 5px 14px rgba(242,148,70,.16)
}
.compose-primary .plus{font-size:20px}
.compose-primary:hover{transform:translateY(-1px);box-shadow:0 8px 18px rgba(242,148,70,.22)}
.console-grid{
  grid-template-columns:232px minmax(320px,var(--mail-list-width,410px)) 44px minmax(360px,1fr);
  background:var(--void)
}
.nav-rail{
  align-items:stretch;padding:20px 13px 15px;border-right:1px solid #283641;background:#111920;
  overflow:auto;scrollbar-width:thin;scrollbar-color:#394955 transparent
}
.rail-brand{display:flex;align-items:center;gap:11px;padding:3px 10px 19px;margin-bottom:4px;border-bottom:1px solid #293640}
.rail-brand-mark{width:34px;height:34px;flex:none;display:grid;place-items:center;border:1px solid rgba(242,161,93,.25);border-radius:11px;background:rgba(242,161,93,.06)}
.rail-brand-mark .sonalit-sigil{width:31px;height:30px;object-fit:contain}
.rail-brand>div:last-child{display:flex;flex-direction:column;gap:4px}
.rail-brand strong{color:#eaf0f3;font-size:10px;font-weight:800;letter-spacing:.11em}
.rail-brand small{color:#82939f;font:8px/1.2 "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.08em}
.rail-mark{display:none}
.rail-label{
  writing-mode:initial;transform:none;align-self:stretch;margin:19px 9px 9px;
  color:#8596a2;font:800 9px/1.2 Manrope,"Segoe UI",sans-serif;letter-spacing:.12em
}
.rail-channels{align-items:stretch;gap:5px;width:100%}
.rail-channel{
  width:100%;height:57px;min-height:57px;display:grid;
  grid-template-columns:32px minmax(0,1fr) auto;grid-template-rows:20px 16px;
  align-items:center;justify-content:initial;gap:0 10px;padding:8px 10px;
  border:1px solid transparent;border-radius:10px;background:transparent;text-align:left;color:#dce5eb
}
.rail-channel:before{left:0;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0}
.rail-channel.active{border-color:#394751;background:linear-gradient(100deg,rgba(242,161,93,.12),rgba(242,161,93,.035));color:#fff2e7}
.rail-channel:hover{color:#fff;background:#1a252e}
.channel-avatar{
  grid-column:1;grid-row:1/3;width:30px;height:30px;display:grid;place-items:center;
  border:1px solid #42515d;border-radius:9px;background:#1a2630;color:#c4d0d7;
  font-size:12px;font-weight:800
}
.rail-channel.active .channel-avatar{border-color:#b87c4a;background:#30241a;color:#ffc28a}
.channel-name{grid-column:2;grid-row:1;align-self:end;font-size:12px;font-weight:750;letter-spacing:0}
.rail-channel small{grid-column:2;grid-row:2;align-self:start;color:#8696a2;font-size:10px;line-height:1.5}
.channel-count{grid-column:3;grid-row:1/3;min-width:18px;height:18px;padding:0 5px;display:grid;place-items:center;border-radius:10px;background:#26343e;color:#d5dfe5;font:700 9px "IBM Plex Mono",ui-monospace,Consolas,monospace}
.rail-channel.active .channel-count{background:rgba(242,161,93,.18);color:#ffc38e}
.rail-divider{width:auto;height:1px;margin:15px 5px 0;background:#2b3944}
.rail-folder{
  width:100%;height:41px;margin:2px 0;display:flex;align-items:center;justify-content:flex-start;gap:13px;
  padding:0 12px;border:1px solid transparent;border-radius:9px;background:transparent;color:#a7b5bf;text-align:left
}
.rail-folder svg{width:17px;height:17px;flex:none;stroke:currentColor;stroke-width:1.65}
.rail-folder .folder-name{font-size:12px;font-weight:600;letter-spacing:0}
.rail-folder:after{content:none}
.rail-folder.active{border-color:rgba(242,161,93,.16);background:rgba(242,161,93,.09);color:#ffd1a5}
.rail-folder:hover{background:#1b2730;color:#f3f6f8}
.folder-count{margin-left:auto;color:#ffc18b;font:10px "IBM Plex Mono",ui-monospace,Consolas,monospace}
.rail-bottom{
  margin-top:auto;min-height:56px;align-items:flex-start;justify-content:center;gap:5px;
  padding:10px 12px;border-top:1px solid #2a3943;color:#9eb0bb;font-size:9px;letter-spacing:.09em
}
.rail-bottom strong{font:800 8px "IBM Plex Mono",ui-monospace,Consolas,monospace;color:#758b98;letter-spacing:.12em}
.rail-access{width:7px;height:7px;margin-bottom:1px;border-radius:50%;border:0;transform:none;background:#73d6aa;box-shadow:0 0 0 3px rgba(115,214,170,.1),0 0 9px rgba(115,214,170,.3)}
.message-workspace{background:#121b23;border-right:1px solid #2a3944}
.workspace-heading{padding:27px 22px 18px;border-bottom:1px solid #2a3944}
.workspace-heading:before{display:none}
.eyebrow,.workspace-code{font:800 9px/1.3 Manrope,"Segoe UI",sans-serif;letter-spacing:.11em;color:#8c9da9;text-transform:uppercase}
.eyebrow-separator{padding:0 4px;color:#d69a64}
.workspace-title-row{align-items:center;margin-top:11px}
.workspace-heading h1{font-size:28px;line-height:1.05;font-weight:800;letter-spacing:-.05em;color:#f4f7f8}
.workspace-subtitle{margin-top:7px;color:#93a4af;font:11px/1.35 Manrope,"Segoe UI",sans-serif;letter-spacing:0}
.workspace-stat{gap:4px}
.workspace-stat span{font:800 8px/1.2 Manrope,"Segoe UI",sans-serif;color:#8595a0;letter-spacing:.08em}
.workspace-stat strong{font-size:18px;font-weight:700;color:#e7eef2}
.mailbox-selector,.folder-strip{display:none}
.list-caption{
  height:48px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:0 17px;border-bottom:1px solid #293843;background:#121b23;color:#a8b5bd
}
.list-caption-left,.list-caption-right{display:flex;align-items:center;gap:11px;min-width:0}
.list-caption-left{font:800 10px Manrope,"Segoe UI",sans-serif;letter-spacing:.08em;color:#d9e2e8}
.list-caption-left i{width:7px;height:7px;border-radius:50%;background:var(--ember);box-shadow:0 0 8px rgba(242,161,93,.3)}
.list-order{color:#7f919d;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.06em;white-space:nowrap}
.filter-switch{display:flex;gap:2px;margin:0;padding:3px;border:1px solid #34434e;border-radius:8px;background:#0f171e}
.filter-tab{height:25px;padding:0 9px;border:0;border-radius:6px;background:transparent;color:#91a1ac;font:700 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.02em}
.filter-tab.active{background:#293640;color:#fff0e2;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.thread-list{display:flex;flex-direction:column;gap:9px;padding:12px 12px 22px;scrollbar-color:#435460 transparent}
.thread{
  min-height:116px;grid-template-columns:42px 7px minmax(0,1fr);align-items:center;gap:10px;
  margin:0;padding:15px 16px;border:1px solid #2b3b46;border-radius:14px;
  background:linear-gradient(145deg,#17232c 0%,#121c24 100%);
  box-shadow:0 8px 22px rgba(0,0,0,.12);
  transition:transform .18s,border-color .18s,background .18s,box-shadow .18s
}
.thread:after{display:none}
.thread:hover{transform:translateY(-1px);border-color:#455764;background:linear-gradient(145deg,#1b2933,#14202a);box-shadow:0 12px 24px rgba(0,0,0,.18)}
.thread.selected{
  border-color:#bd8558;
  background:linear-gradient(115deg,rgba(242,161,93,.16),rgba(242,161,93,.055));
  box-shadow:inset 0 0 0 1px rgba(242,161,93,.13),0 10px 24px rgba(0,0,0,.16)
}
.thread-index{
  width:42px;height:42px;display:grid;place-items:center;align-self:start;margin-top:1px;
  border:1px solid #465864;border-radius:14px;background:linear-gradient(145deg,#263642,#1a2731);color:#e0e8ed;
  font:800 13px Manrope,"Segoe UI",sans-serif;letter-spacing:0
}
.thread.unread .thread-index{border-color:#855d3e;background:#30261e;color:#ffc38e}
.thread-signal{width:7px;display:flex;align-items:center;justify-content:center}
.thread-signal i{width:5px;height:5px;border-radius:50%;background:#50616d;box-shadow:none}
.thread.unread .thread-signal i{width:7px;height:7px;background:var(--ember);box-shadow:0 0 0 3px rgba(242,161,93,.12),0 0 8px rgba(242,161,93,.4)}
.thread-main{min-width:0;gap:6px}
.thread-top{align-items:center;margin-bottom:1px}
.thread-sender{font-size:13px;line-height:1.3;font-weight:800;color:#edf3f6}
.thread.unread .thread-sender{color:#fff}
.thread-date{font:10px/1.2 Manrope,"Segoe UI",sans-serif;color:#8d9ca7}
.thread-subject{font-size:14px;line-height:1.35;font-weight:800;letter-spacing:-.018em;color:#f2f5f7}
.thread-preview{font-size:12px;line-height:1.5;font-weight:500;color:#a4b1ba}
.thread-bottom{min-height:13px;gap:6px;margin-top:1px}
.thread-unread,.thread-read{font:800 8px/1 Manrope,"Segoe UI",sans-serif;letter-spacing:.07em}
.thread-unread{color:#f1b17a}
.thread-read{color:#71838f}
.thread-tag{padding:4px 8px;border:1px solid #3a4b57;border-radius:999px;background:#1a2933;color:#c1ccd3;font:750 9px/1 Manrope,"Segoe UI",sans-serif;letter-spacing:.02em}
.thread-tag.draft-tag{border-color:#785c41;background:#30251b;color:#ffc38d}
.thread-open{display:none}
.stream-empty{margin:22px 16px;padding:26px 18px;border:1px dashed #3a4a55;border-radius:13px;background:#141e26}
.stream-empty-title{font:800 12px Manrope,"Segoe UI",sans-serif;letter-spacing:.08em;color:#dce5ea}
.stream-empty p{max-width:260px;font-size:12px;line-height:1.6;color:#91a0aa}
.list-loading{min-height:180px;color:#9aabb6;font:10px Manrope,"Segoe UI",sans-serif;letter-spacing:.1em}
.list-more{padding:14px 16px}
.list-more button{width:100%;min-height:39px;border:1px solid #3b4b56;border-radius:8px;background:#18232c;color:#d9e2e8;font:700 10px Manrope,"Segoe UI",sans-serif;letter-spacing:.04em}
.list-more button:hover{border-color:#b77b49;background:#202e38}
.reader{background:var(--paper);color:var(--ink)}
.reader-head{
  padding:20px clamp(20px,3vw,38px) 20px;border-bottom:1px solid var(--paper-line);
  background:#f5f7f5;color:var(--ink)
}
.reader-toolbar{gap:9px;margin-bottom:20px}
.reader-back{
  height:32px;padding:0 11px;border:1px solid #d6dfda;border-radius:8px;
  background:#fff;color:#52626b;font:750 10px Manrope,"Segoe UI",sans-serif;letter-spacing:.02em
}
.reader-back:hover{border-color:#c28a59;background:#fff8f1;color:#854c20}
.reader-path{color:#85938e;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.07em}
.reader-path i{background:#75b899;box-shadow:0 0 0 3px rgba(117,184,153,.13)}
.reader-tools{gap:6px}
.reader-action{
  width:34px;height:32px;border:1px solid #d6dfda;border-radius:8px;
  background:#fff;color:#596971;font-size:14px
}
.reader-action:hover{border-color:#c58c5d;background:#fff6ee;color:#854c20;transform:none}
.reader-title-wrap{max-width:980px}
.reader-kicker{color:#8c9993;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.1em}
.reader-subject{margin:10px 0 10px;color:#17242b;font-size:clamp(23px,2.2vw,32px);font-weight:800;line-height:1.14;letter-spacing:-.05em}
.reader-from{color:#66767d;font:11px/1.45 Manrope,"Segoe UI",sans-serif}
.reader-from span{padding:0 4px;color:#a3afaa}
.message-scroll{
  flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;
  padding:26px clamp(18px,3vw,38px) 32px;background:var(--paper-deep)
}
.message{
  max-width:950px;margin:0 0 18px;padding:23px 26px 25px;
  border:1px solid #dce4df;border-radius:18px;background:#fff;
  box-shadow:0 5px 18px rgba(29,48,40,.055);animation:threadArrive .25s both
}
.message-index{display:none}
.message-head{align-items:center;gap:13px;margin-bottom:0;padding-bottom:14px;border-bottom:1px solid #edf1ee}
.avatar{
  width:42px;height:42px;flex:none;display:grid;place-items:center;border:1px solid #e8cfb8;
  border-radius:14px;background:linear-gradient(145deg,#fff7ef,#f6e8d9);color:#89532b;font-size:14px;font-weight:800
}
.message-ident{gap:4px}
.message-name{color:#1e2d35;font-size:14px;font-weight:800;letter-spacing:-.01em}
.message-address{color:#65757d;font:600 11px/1.45 Manrope,"Segoe UI",sans-serif}
.message-address span{padding:0 4px;color:#b1bbb6;font-size:8px;font-weight:800}
.message-time{color:#87948e;font:10px/1.3 Manrope,"Segoe UI",sans-serif}
.message-body{padding:20px 0 3px 55px;color:#27363d;font-size:15px;font-weight:500;line-height:1.8;overflow-wrap:anywhere}
.message-body pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;color:#27363d;font:500 15px/1.8 Manrope,"Segoe UI",sans-serif}
.message-body iframe{display:block;width:100%;min-height:180px;border:0;background:#fff}
.attachment-strip{margin:15px 0 0 50px}
.attachment-link{border:1px solid #d7e1dc;border-radius:8px;background:#f7faf8;color:#40515a;font:650 11px Manrope,"Segoe UI",sans-serif}
.attachment-link:hover{border-color:#c98e5d;background:#fff7ef;color:#8c562b}
.reply-box{flex:none;padding:16px clamp(18px,3vw,38px) calc(16px + env(safe-area-inset-bottom));border-top:1px solid #d7e0db;background:#f5f7f5}
.reply-inner{max-width:950px;margin:0;padding:15px 17px;border:1px solid #d9e1dc;border-radius:13px;background:#fff;box-shadow:0 2px 7px rgba(29,48,40,.03)}
.reply-topline{color:#8b9993;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.1em}
.reply-to{margin:9px 0 8px;color:#718087;font:11px Manrope,"Segoe UI",sans-serif}
.reply-to strong{color:#293840;font-weight:700}
.reply-inner textarea{width:100%;min-height:76px;padding:12px 13px;border:1px solid #dbe3de;border-radius:9px;background:#fbfcfb;color:#27363c;font:13px/1.6 Manrope,"Segoe UI",sans-serif}
.reply-inner textarea:focus{border-color:#cb9568;outline:0;box-shadow:0 0 0 3px rgba(203,149,104,.12)}
.reply-actions{gap:12px;margin-top:10px}
.reply-all-toggle{color:#62727a;font:750 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.03em}
.reply-all-toggle input{accent-color:#c77e43}
.reply-actions .hint{color:#8a9991;font:10px Manrope,"Segoe UI",sans-serif}
.send-btn{min-height:36px;padding:0 15px;border:1px solid #e4a46f;border-radius:8px;background:linear-gradient(135deg,#ffc18c,#f0a05d);color:#28180c;font:800 10px Manrope,"Segoe UI",sans-serif;letter-spacing:.035em}
.send-btn:hover{filter:brightness(1.035);box-shadow:0 4px 12px rgba(197,126,67,.15)}
.reader-empty{padding:34px 42px;background:var(--paper);color:var(--ink)}
.reader-hud{height:min(34vh,285px);max-width:680px;margin:0 auto 5px;border-color:#d6dfda}
.reader-hud:before,.reader-hud:after{border-color:#d6dfda}
.hud-code,.hud-coordinate{color:#81908a;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.09em}
.hero-mark{max-width:230px;max-height:210px;opacity:.72;filter:none}
.hero-beam{opacity:.15}
.reader-wordmark{color:#223038;font-size:20px;letter-spacing:.2em}
.reader-wordmark span{color:#bd7540}
.reader-tagline{color:#86928b;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.1em}
.empty-content{max-width:560px;margin:28px auto 0}
.empty-content .eyebrow{color:#9a795d}
.empty-content h2{margin:12px 0 8px;color:#1e2a31;font-size:24px;font-weight:760;letter-spacing:-.04em}
.empty-content p{max-width:470px;color:#6c7a80;font-size:13px;line-height:1.7}
.empty-shortcuts{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.empty-shortcuts span{display:inline-flex;align-items:center;gap:6px;color:#63727a;font-size:10px;font-weight:650}
.empty-shortcuts kbd{min-width:23px;height:23px;display:inline-grid;place-items:center;padding:0 6px;border:1px solid #d7dfda;border-radius:6px;background:#fff;color:#3e4c53;font:700 10px "IBM Plex Mono",ui-monospace,Consolas,monospace;box-shadow:0 1px 0 #d6ddd9}
.reader-footer{left:28px;right:28px;bottom:18px;padding-top:11px;border-top:1px solid #d9e0dc;color:#89958f;font:800 8px Manrope,"Segoe UI",sans-serif;letter-spacing:.08em}
.reader-footer span:first-child{color:#6f8d7c}
.reader-footer i{background:#6eb18b;box-shadow:0 0 0 3px rgba(110,177,139,.12)}
.reader-loading{color:#677780;font:10px Manrope,"Segoe UI",sans-serif;letter-spacing:.06em}
.reader-failure{color:#29373d;background:var(--paper);padding:30px}
.reader-failure h2{font-size:23px;color:#1f2b31}
.reader-failure p{font-size:13px;color:#64737a}
.modal-backdrop{background:rgba(4,9,13,.72);backdrop-filter:blur(12px)}
.modal{border:1px solid #34434d;border-radius:15px;background:#141e26;box-shadow:0 28px 90px rgba(0,0,0,.45)}
.modal-head{padding:17px 21px;border-bottom:1px solid #2d3a44}
.modal-head strong{display:block;margin-top:5px;color:#edf3f6;font-size:14px;letter-spacing:.015em}
.modal-head .eyebrow{font-size:9px}
.compose{gap:12px;padding:20px 22px}
.compose-label{gap:7px;color:#afbdc6;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.07em}
.compose input:not([type=file]),.compose textarea{min-height:42px;padding:10px 12px;border:1px solid #3a4a56;border-radius:8px;background:#0f171e;color:#eef3f6;font:13px Manrope,"Segoe UI",sans-serif}
.compose textarea{min-height:170px;line-height:1.6}
.compose input::placeholder,.compose textarea::placeholder{color:#73838e}
.compose input:focus,.compose textarea:focus{border-color:#c88750;outline:0;box-shadow:0 0 0 3px rgba(200,135,80,.12)}
.compose-foot{align-items:center}
.compose-foot .hint{color:#899aa5;font:9px Manrope,"Segoe UI",sans-serif}
.compose-secondary{min-height:36px;border:1px solid #465660;border-radius:8px;background:#1a2730;color:#c5d0d7;font:750 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.04em}
.compose-secondary:hover{border-color:#bd895f;background:#23313a;color:#ffe1c4}
.toast{border:1px solid #3b4b55;border-radius:9px;background:#17232c;color:#f0f4f6;box-shadow:0 12px 30px rgba(0,0,0,.25);font:12px Manrope,"Segoe UI",sans-serif}
.notification-modal{max-width:560px}
.notification-content{padding:20px}
.notification-master strong,.notification-channel-copy strong{font:750 11px Manrope,"Segoe UI",sans-serif;letter-spacing:.02em}
.notification-master small,.notification-channel-copy small{font:11px/1.45 Manrope,"Segoe UI",sans-serif}
.notification-channel-index{font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.08em}
.tone-test{height:31px;border-radius:7px;font:750 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.04em}
.notification-status{border-radius:7px;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.06em}
.notification-footnote{font:10px/1.55 Manrope,"Segoe UI",sans-serif}
@media(max-width:1160px) and (min-width:841px){
  .command-bar{grid-template-columns:220px minmax(0,1fr) auto;padding:0 17px;gap:14px}
  .command-context{gap:8px}
  .context-code{font-size:8px}
  .console-grid{grid-template-columns:68px minmax(310px,var(--mail-list-width,380px)) 44px minmax(300px,1fr)}
  .nav-rail{align-items:center;padding:14px 7px}
  .rail-brand{padding:0 0 13px;border:0}
  .rail-brand>div:last-child,.rail-label,.rail-channel .channel-name,.rail-channel small,.rail-divider,.rail-folder .folder-name,.rail-bottom span,.rail-bottom strong{display:none}
  .rail-channels{align-items:center}
  .rail-channel{width:48px;height:48px;min-height:48px;display:flex;justify-content:center;padding:0}
  .channel-avatar{width:30px;height:30px}
  .channel-count{position:absolute;right:0;top:0;min-width:15px;height:15px;padding:0 3px;font-size:8px}
  .rail-folder{width:46px;height:42px;justify-content:center;padding:0}
  .folder-count{display:none}
  .rail-bottom{align-items:center;width:100%;padding:12px 0 4px;border-top:0}
  .workspace-heading{padding:23px 18px 16px}
  .thread{padding-left:13px;padding-right:13px}
  .reader-head{padding-left:22px;padding-right:22px}
}
@media(max-width:840px) and (min-width:641px){
  .command-bar{grid-template-columns:minmax(160px,1fr) auto}
  .command-context{display:none}
  .console-grid{grid-template-columns:58px minmax(260px,var(--mail-list-width,330px)) 44px minmax(240px,1fr)}
  .nav-rail{align-items:center;padding:12px 5px}
  .rail-brand{padding:0 0 12px;border:0}
  .rail-brand>div:last-child,.rail-label,.rail-channel .channel-name,.rail-channel small,.rail-divider,.rail-folder .folder-name,.rail-bottom span,.rail-bottom strong{display:none}
  .rail-channel{width:44px;height:45px;min-height:45px;display:flex;justify-content:center;padding:0}
  .channel-avatar{width:28px;height:28px}
  .channel-count{position:absolute;right:-2px;top:-2px;min-width:14px;height:14px;padding:0 2px;font-size:8px}
  .rail-folder{width:42px;height:40px;justify-content:center;padding:0}
  .folder-count{display:none}
  .list-caption{padding:0 11px}
  .list-order{display:none}
  .thread{grid-template-columns:30px 6px minmax(0,1fr);gap:7px;padding:12px 10px}
  .thread-index{width:30px;height:30px}
  .thread-sender{font-size:11px}
  .thread-subject{font-size:12px}
  .thread-preview{font-size:10px}
  .reader-head{padding:16px}
  .reader-toolbar{flex-wrap:wrap;margin-bottom:13px}
  .reader-path{display:none}
  .reader-subject{font-size:21px}
  .message-scroll{padding:15px}
  .message{padding:16px}
  .message-body{padding-left:0;font-size:13px}
  .reply-box{padding:12px}
}
@media(max-width:640px){
  .command-bar{height:63px;flex-basis:63px;padding:0 11px;grid-template-columns:minmax(0,1fr) auto;gap:8px}
  .brand-emblem{width:40px;height:40px;flex-basis:40px}
  .brand-emblem .sonalit-sigil{width:39px;height:38px}
  .brand-name{font-size:11px;letter-spacing:.14em}
  .brand-meta{font-size:7px;letter-spacing:.08em}
  .command-actions{gap:5px}
  .search-console{width:36px;height:36px;padding:0;justify-content:center;border:0;background:transparent}
  .search-console:focus-within{width:min(42vw,180px);padding:0 8px;border:1px solid #9b673a}
  .command-action{width:34px;height:35px}
  .compose-primary{width:36px;height:35px;justify-content:center;padding:0}
  .compose-primary .compose-label{display:none}
  .console-grid{display:block;position:relative;overflow:hidden}
  .nav-rail{display:none}
  .message-workspace{position:absolute;inset:0;bottom:0;width:100%;height:100%;border:0}
  .workspace-heading{padding:16px 15px 12px}
  .workspace-heading h1{font-size:24px}
  .workspace-subtitle{font-size:10px;margin-top:6px}
  .workspace-stat span{font-size:7px}
  .workspace-stat strong{font-size:15px}
  .mailbox-selector{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #2a3944}
  .mailbox-select{min-height:58px;padding:8px 10px;gap:7px;border-right:1px solid #2a3944;background:#141e26}
  .mailbox-code{width:25px;height:25px;border-radius:8px;font-size:9px}
  .mailbox-text strong{font-size:9px}
  .mailbox-text small{font-size:8px}
  .mailbox-count{font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace}
  .folder-strip{display:flex;align-items:center;gap:3px;padding:8px;overflow-x:auto;border-bottom:1px solid #2a3944;background:#101820}
  .folder-tab{height:31px;padding:0 8px;border-radius:7px;font:750 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.02em}
  .folder-tab svg{width:13px;height:13px}
  .filter-switch{margin-left:auto;padding:2px}
  .filter-tab{height:24px;padding:0 7px;font-size:8px}
  .list-caption{height:39px;padding:0 13px}
  .list-caption-left{font-size:9px}
  .list-order{display:none}
  .thread{min-height:96px;padding:12px 11px;grid-template-columns:31px 6px minmax(0,1fr);gap:7px}
  .thread-index{width:31px;height:31px;border-radius:10px;font-size:10px}
  .thread-sender{font-size:11px}
  .thread-date{font-size:9px}
  .thread-subject{font-size:12px}
  .thread-preview{font-size:10px;line-height:1.4}
  .thread-unread,.thread-read,.thread-tag{font-size:7px}
  .reader{display:none;position:absolute;inset:0;width:100%;height:100%;z-index:8;overflow:hidden}
  .console-grid.show-reader .message-workspace{display:none}
  .console-grid.show-reader .reader{display:flex}
  .reader-empty{padding:16px}
  .reader-hud{height:190px;width:100%;margin-bottom:0}
  .hero-mark{width:160px;max-height:155px}
  .reader-wordmark{font-size:16px}
  .reader-tagline{font-size:7px}
  .empty-content{margin-top:18px}
  .empty-content h2{font-size:21px}
  .empty-content p{font-size:12px}
  .empty-shortcuts{gap:8px;margin-top:15px}
  .reader-footer{left:13px;right:13px;bottom:12px;font-size:7px}
  .reader-head{padding:13px 13px 14px}
  .reader-toolbar{gap:5px;margin-bottom:13px;flex-wrap:wrap}
  .reader-path{display:none}
  .reader-back{height:29px;font-size:9px}
  .reader-tools{gap:4px}
  .reader-action{height:29px;width:30px}
  .reader-subject{margin:7px 0;font-size:20px}
  .reader-from{font-size:10px}
  .message-scroll{padding:12px 10px}
  .message{padding:14px 13px;border-radius:11px}
  .message-head{gap:9px;flex-wrap:wrap}
  .avatar{width:33px;height:33px}
  .message-name{font-size:12px}
  .message-address{font-size:9px}
  .message-time{font-size:9px}
  .message-body{padding:15px 0 2px;font-size:13px;line-height:1.65}
  .message-body pre{font-size:13px;line-height:1.65}
  .attachment-strip{margin:12px 0 0}
  .reply-box{padding:9px 9px calc(9px + env(safe-area-inset-bottom))}
  .reply-inner{padding:11px;border-radius:10px}
  .reply-topline{font-size:8px}
  .reply-inner textarea{min-height:64px;font-size:12px}
  .reply-actions{gap:8px;flex-wrap:wrap}
  .reply-actions .hint{display:none}
  .send-btn{min-height:35px;font-size:9px}
  .modal-backdrop{padding:9px}
  .modal{width:100%;max-height:calc(100dvh - 18px);overflow:auto}
  .compose{padding:14px;gap:10px}
  .compose textarea{min-height:125px}
  .compose-foot{gap:9px}
  .compose-controls{width:100%;justify-content:stretch}
  .compose-controls button{flex:1}
  .compose-foot>.hint{width:100%;max-width:none}
  .notification-content{padding:14px}
  .notification-channel-row{grid-template-columns:minmax(0,1fr) auto;gap:8px}
  .tone-test{grid-column:1/-1;justify-self:start}
  .notification-intro{padding:11px}
}
@media(prefers-reduced-motion:reduce){
  .brand-emblem:before{animation:none}
  .thread,.message,.modal{animation:none}
}


/* Resend-backed conversation labels */
.custom-labels{display:flex;flex-direction:column;gap:2px}
.label-rail-divider{margin-top:18px}
.labels-none{padding:5px 12px;color:#6f808b;font:10px Manrope,"Segoe UI",sans-serif}
.label-folder{height:34px;margin:1px 0;gap:10px}
.label-folder .folder-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.label-color-dot,.label-choice-swatch{width:9px;height:9px;flex:none;border-radius:50%;background:var(--label-color);box-shadow:0 0 0 3px rgba(200,140,90,.13)}
.custom-label-tag{border-color:var(--label-color);background:rgba(180,120,70,.12);color:#f2c39b}
.mobile-custom-labels{display:flex;align-items:center;gap:5px;flex:none}
.mobile-label{height:29px;display:inline-flex;align-items:center;gap:6px;padding:0 9px;border:1px solid #394852;border-radius:7px;background:#16232b;color:#c4d0d7;white-space:nowrap;font:700 9px Manrope,"Segoe UI",sans-serif}
.mobile-label.active{border-color:#a9794f;background:#2d251d;color:#ffd6af}
.mobile-label .label-color-dot{width:7px;height:7px;box-shadow:none}
.mobile-manage-labels{height:29px;flex:none;padding:0 9px;border:1px dashed #46545e;border-radius:7px;background:transparent;color:#b7c4cb;font:750 8px Manrope,"Segoe UI",sans-serif;letter-spacing:.04em}
.labels-none-mobile{padding:0 5px;color:#71828d;font:9px Manrope,"Segoe UI",sans-serif;white-space:nowrap}
.manage-labels-button{height:34px;margin:7px 2px 10px;padding:0 11px;border:1px dashed #46545e;border-radius:8px;background:transparent;color:#adbdc6;text-align:left;font:650 10px Manrope,"Segoe UI",sans-serif}
.manage-labels-button:hover{border-color:#bd8a61;background:rgba(242,161,93,.06);color:#ffd4ad}
.labels-modal{width:min(100%,560px);max-height:min(88dvh,760px);overflow:auto}
.labels-content{padding:21px}
.labels-modal-intro{display:flex;align-items:center;gap:13px;padding:14px;border:1px solid rgba(242,161,93,.18);border-radius:10px;background:rgba(242,161,93,.06)}
.labels-modal-icon{width:38px;height:38px;flex:none;display:grid;place-items:center;border:1px solid rgba(242,161,93,.4);border-radius:11px;background:rgba(242,161,93,.08);color:#ffc28c;font-size:22px;font-weight:700}
.labels-modal-intro strong{display:block;color:#f0f4f6;font-size:13px;font-weight:750}
.labels-modal-intro p{margin:5px 0 0;color:#91a2ad;font-size:11px;line-height:1.5}
.labels-section-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:19px 1px 9px}
.labels-section-heading span{color:#aebdc6;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.08em}
.labels-section-heading small{color:#73848e;font:9px Manrope,"Segoe UI",sans-serif}
.labels-list{display:grid;grid-template-columns:1fr 1fr;gap:7px;max-height:180px;overflow:auto}
.label-choice{min-height:42px;display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #35434d;border-radius:8px;background:#111a21;color:#dce5ea;cursor:pointer}
.label-choice:hover{border-color:#9d7657;background:#19252d}
.label-choice input{width:15px;height:15px;flex:none;accent-color:#e7a66e}
.label-choice input:disabled{opacity:.45}
.label-choice-swatch{width:10px;height:10px;box-shadow:none}
.label-choice-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:650 11px Manrope,"Segoe UI",sans-serif}
.labels-empty{grid-column:1/-1;padding:16px;border:1px dashed #3c4c57;border-radius:8px;color:#91a0aa;font:11px/1.55 Manrope,"Segoe UI",sans-serif}
.labels-save,.labels-create-form button{min-height:37px;padding:0 14px;border:1px solid #e2a16b;border-radius:8px;background:linear-gradient(135deg,#ffc18c,#f0a05d);color:#29190d;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.06em}
.labels-save{width:100%;margin-top:11px}
.labels-save:hover,.labels-create-form button:hover{filter:brightness(1.04);box-shadow:0 4px 12px rgba(197,126,67,.15)}
.labels-save:disabled,.labels-create-form button:disabled{opacity:.55;cursor:wait}
.bulk-label-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}
.bulk-label-actions button{min-height:38px;padding:0 12px;border:1px solid #bb8054;border-radius:8px;background:#2b251f;color:#ffd0a8;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.05em}
.bulk-label-actions button:hover{background:#3a2b20;border-color:#e0a16d}
.bulk-label-actions button:disabled{opacity:.5;cursor:wait}
.labels-create-divider{height:1px;margin:19px 0 15px;background:#2d3b45}
.labels-create-form{display:grid;grid-template-columns:minmax(0,1fr) 68px auto;align-items:end;gap:9px}
.labels-create-form label{display:flex;flex-direction:column;gap:6px}
.labels-create-form label>span{color:#8fa0aa;font:800 8px Manrope,"Segoe UI",sans-serif;letter-spacing:.09em}
.labels-create-form input[type=text]{height:39px;min-width:0;padding:0 10px;border:1px solid #394954;border-radius:8px;background:#0f171e;color:#edf2f5;font:12px Manrope,"Segoe UI",sans-serif}
.labels-create-form input[type=text]:focus{border-color:#c88750;outline:0;box-shadow:0 0 0 3px rgba(200,135,80,.12)}
.labels-color-field input[type=color]{width:68px;height:39px;padding:4px;border:1px solid #394954;border-radius:8px;background:#0f171e}
.labels-create-form button{height:39px}
.labels-modal-note{margin:13px 0 0;color:#768792;font:10px/1.55 Manrope,"Segoe UI",sans-serif}
.reader-action#labels-thread{font-weight:800;color:#a87549}
.reader-action#labels-thread:hover{color:#754a27}
@media(max-width:1160px) and (min-width:641px){
 .custom-labels{align-items:center;width:100%}
 .label-folder{width:46px;height:39px;justify-content:center;padding:0}
 .label-folder .folder-name,.labels-none,.manage-labels-button,.label-rail-divider{display:none}
}
@media(max-width:640px){
 .folder-strip{gap:5px}
 .mobile-label{height:28px;padding:0 7px;font-size:8px}
 .mobile-manage-labels{height:28px;padding:0 7px}
 .labels-content{padding:14px}
 .labels-list{grid-template-columns:1fr}
 .labels-create-form{grid-template-columns:minmax(0,1fr) 64px}
 .labels-create-form button{grid-column:1/-1;width:100%}
 .labels-color-field input[type=color]{width:64px}
}


/* Command palette and reading-density control */
.palette-trigger{width:auto;min-width:43px;padding:0 8px;color:#d7e1e7;font:800 9px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:-.04em}
.palette-trigger:hover{color:#ffd2a7}
.density-toggle{height:25px;padding:0 8px;border:1px solid #34434e;border-radius:6px;background:#17232b;color:#b5c2ca;font:800 8px Manrope,"Segoe UI",sans-serif;letter-spacing:.06em}
.density-toggle:hover{border-color:#ad7b50;color:#ffd6af}
html[data-mail-density="compact"] .thread{min-height:90px;padding-top:11px;padding-bottom:11px}
html[data-mail-density="compact"] .thread-main{gap:4px}
html[data-mail-density="compact"] .thread-bottom{margin-top:0}
html[data-mail-density="compact"] .thread-index{width:31px;height:31px}
html[data-mail-density="compact"] .thread-preview{line-height:1.35}
html[data-mail-density="compact"] .thread-list{padding-top:3px}
.command-modal{width:min(100%,620px);max-height:min(78dvh,690px);overflow:hidden;padding:0}
.command-search-row{height:66px;display:flex;align-items:center;gap:13px;padding:0 18px;border-bottom:1px solid #31404a;background:#111a21}
.command-search-symbol{color:#e7ac7a;font-size:22px}
.command-search-row input{flex:1;min-width:0;height:44px;border:0;outline:0;background:transparent;color:#eff4f7;font:14px Manrope,"Segoe UI",sans-serif}
.command-search-row input::placeholder{color:#778994}
.command-search-row kbd{padding:4px 7px;border:1px solid #3b4b56;border-radius:5px;color:#91a1ab;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace}
.command-search-row button{width:30px;height:30px;border:0;border-radius:7px;background:transparent;color:#8fa0aa;font-size:20px}
.command-search-row button:hover{background:#25323b;color:#f5c18e}
.command-palette-heading{display:flex;align-items:center;justify-content:space-between;padding:15px 18px 8px}
.command-palette-heading span{color:#c2cdd3;font:800 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.11em}
.command-palette-heading small{color:#778995;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.06em}
.command-results{max-height:min(48dvh,420px);overflow:auto;padding:5px 9px 12px}
.command-result{width:100%;min-height:58px;display:flex;align-items:center;gap:12px;padding:8px 10px;border:1px solid transparent;border-radius:9px;background:transparent;color:#e0e8ed;text-align:left}
.command-result:hover,.command-result.active{border-color:#3c4d58;background:#1c2932}
.command-result.active{box-shadow:inset 2px 0 #e9a365}
.command-result-glyph{width:31px;height:31px;flex:none;display:grid;place-items:center;border:1px solid #394954;border-radius:8px;background:#192630;color:#f3b780;font-size:15px;font-weight:800}
.command-result-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.command-result-copy strong{color:#edf2f5;font-size:11px;font-weight:700}
.command-result-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#8799a4;font-size:10px}
.command-result kbd{min-width:23px;padding:4px 6px;border:1px solid #3a4a55;border-radius:5px;color:#a9b8c1;text-align:center;font:9px "IBM Plex Mono",ui-monospace,Consolas,monospace}
.command-no-results{padding:25px 14px;color:#92a2ad;text-align:center;font:11px Manrope,"Segoe UI",sans-serif}
.command-palette-footer{display:flex;justify-content:space-between;gap:10px;padding:11px 17px;border-top:1px solid #2e3d47;background:#10181f;color:#7d8d98;font:8px "IBM Plex Mono",ui-monospace,Consolas,monospace;letter-spacing:.07em}
@media(max-width:640px){
 .palette-trigger{min-width:38px;height:35px;padding:0 5px;font-size:8px}
 .density-toggle{height:24px;padding:0 6px;font-size:7px}
 html[data-mail-density="compact"] .thread{min-height:70px;padding-top:8px;padding-bottom:8px}
 .command-modal{width:100%;max-height:min(78dvh,640px)}
 .command-search-row{height:58px;padding:0 12px;gap:9px}
 .command-search-row input{font-size:13px}
 .command-result{min-height:55px}
 .command-palette-footer{font-size:7px;padding:10px 11px}
}



.mail-splitter{position:relative;z-index:4;display:flex;align-items:center;justify-content:center;width:44px;min-width:44px;height:100%;border:0;background:#0e161d;cursor:col-resize;touch-action:none;outline:none;transition:background .18s}
.mail-splitter:before{content:"";position:absolute;inset:0 auto 0 21px;width:1px;background:linear-gradient(180deg,transparent,#3c4c58 12%,#3c4c58 88%,transparent)}
.mail-splitter span{position:relative;width:4px;height:42px;border-radius:5px;background:#526572;box-shadow:0 0 0 3px rgba(133,157,170,.08);transition:height .18s,background .18s,box-shadow .18s}
.mail-splitter:hover,.mail-splitter:focus-visible{background:#17232b}
.mail-splitter:hover span,.mail-splitter:focus-visible span{height:58px;background:#f0b27e;box-shadow:0 0 0 4px rgba(240,178,126,.12),0 0 16px rgba(240,178,126,.25)}
body.mail-resizing,body.mail-resizing *{cursor:col-resize!important;user-select:none!important}
body.mail-resizing iframe{pointer-events:none}
@media(max-width:640px){.mail-splitter{display:none}}
@media(prefers-reduced-motion:reduce){.mail-splitter,.mail-splitter span{transition:none}}



/* Legacy component base — superseded by the Atelier workspace */
:root{
  color-scheme:dark;
  --void:#080e14;
  --black:#0d151e;
  --graphite:#111d28;
  --panel:#172633;
  --panel-raised:#1b2b38;
  --line:#293c49;
  --line-strong:#39505e;
  --silver:#eef3f5;
  --muted:#9aaab5;
  --ember:#f29a58;
  --ember-bright:#ffb16f;
  --support:#83bdd1;
  --success:#72c6a1;
  --paper:#f6f1e8;
  --paper-deep:#eee8de;
  --paper-line:#ded6ca;
  --ink:#18242c;
  --ink-muted:#65747a;
  --radius-sm:10px;
  --radius-md:15px;
  --radius-lg:21px;
  --shadow-panel:0 10px 28px rgba(0,0,0,.16);
}
html,body{background:var(--void);color:var(--silver);font-family:Manrope,"Segoe UI",system-ui,sans-serif}
button,input,textarea{font-family:inherit}
button:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{
  outline:3px solid rgba(242,154,88,.62);outline-offset:3px
}
.app{background:var(--void)}
.command-bar{
  height:72px;flex-basis:72px;grid-template-columns:minmax(220px,300px) minmax(140px,1fr) auto;
  gap:22px;padding:0 25px;background:linear-gradient(180deg,#0d151e,#0a1118);
  border-bottom:1px solid #263946
}
.command-bar:after{width:34%;background:linear-gradient(90deg,var(--ember),rgba(131,189,209,.22),transparent);opacity:.8}
.brand-lockup{gap:13px}
.brand-emblem{width:52px;height:50px;flex-basis:52px}
.brand-emblem:before{border-color:rgba(242,154,88,.28);border-right-color:transparent;animation:brandOrbit 38s linear infinite}
.brand-emblem .sonalit-sigil{width:51px;height:49px}
.brand-name{font-size:15px;letter-spacing:.16em;font-weight:850}
.brand-meta{font-size:9px;letter-spacing:.12em;color:#8b9da9}
.command-context{gap:16px}
.context-code{font-size:9px;color:#91a2ae;letter-spacing:.1em}
.session-state{font-size:9px;letter-spacing:.08em}
.command-actions{gap:8px}
.search-console{
  width:clamp(190px,22vw,290px);height:44px;padding:0 14px;border-radius:12px;
  border:1px solid #304553;background:#111d27
}
.search-console:focus-within{border-color:rgba(242,154,88,.8);background:#14232e}
.search-console svg{width:17px;height:17px}
.search-console input{font-size:12px}
.command-action{
  width:44px;height:44px;border-radius:12px;border:1px solid #304553;
  background:#111d27;color:#c1cdd4;transition:transform .18s,border-color .18s,background .18s,color .18s
}
.command-action:hover{transform:translateY(-1px);border-color:#b77a4c;background:#1a2a35;color:#fff}
.palette-trigger{width:auto;min-width:48px;padding:0 10px;font:700 11px "IBM Plex Mono",monospace}
.compose-primary{
  height:44px;min-width:154px;padding:0 16px;gap:10px;border-radius:12px;
  border:1px solid #f6ad70;background:linear-gradient(115deg,#ffc28b,#f39a58 78%,#db7b39);
  box-shadow:0 6px 18px rgba(220,125,61,.16);font-size:10px;letter-spacing:.08em
}
.compose-primary:hover{transform:translateY(-1px);box-shadow:0 9px 22px rgba(220,125,61,.24)}
.compose-primary .plus{font-size:20px}
.console-grid{grid-template-columns:78px minmax(360px,430px) minmax(0,1fr);background:#0a1118}
.nav-rail{padding:19px 0 15px;background:linear-gradient(180deg,#0e1720,#0b1219);border-right-color:#293c49}
.rail-brand{display:flex;align-items:center;gap:8px;margin:0 0 25px;padding:0 7px}
.rail-brand-mark{width:37px;height:37px;display:grid;place-items:center;flex:none}
.rail-brand-mark .sonalit-sigil{width:36px;height:36px;object-fit:contain}
.rail-brand strong{display:block;color:#dce6eb;font-size:8px;font-weight:850;letter-spacing:.1em}
.rail-brand small{display:block;margin-top:4px;color:#80929e;font:7px "IBM Plex Mono",monospace;letter-spacing:.06em}
.rail-label{font-size:8px;color:#81929d;letter-spacing:.14em;margin-bottom:12px}
.rail-channels{gap:8px}
.rail-channel{
  width:58px;height:60px;border-radius:13px;gap:5px;color:#91a1ac;
  border:1px solid transparent;background:transparent
}
.rail-channel span:first-child{font-size:10px;font-weight:700}
.rail-channel span:last-child{font:700 8px Manrope,sans-serif;letter-spacing:.02em}
.rail-channel small{display:none}
.rail-channel:before{left:-10px;top:10px;bottom:10px;width:3px;border-radius:3px}
.rail-channel.active{border-color:rgba(242,154,88,.28);background:linear-gradient(145deg,rgba(242,154,88,.15),rgba(242,154,88,.035));color:#ffe0c4}
.rail-channel[data-mailbox="support"].active{border-color:rgba(131,189,209,.35);background:linear-gradient(145deg,rgba(131,189,209,.15),rgba(131,189,209,.035));color:#d6f0f8}
.rail-divider{width:38px;margin:18px 0 15px;background:#2d414e}
.rail-folder{
  width:54px;height:45px;margin:2px 0;border-radius:11px;gap:3px;
  color:#82939e;transition:background .18s,border-color .18s,color .18s
}
.rail-folder svg{width:17px;height:17px}
.rail-folder .folder-name{font:700 8px Manrope,sans-serif;letter-spacing:.01em}
.rail-folder.active{color:#ffd0a8;border-color:rgba(242,154,88,.24);background:rgba(242,154,88,.09)}
.rail-folder:hover{background:rgba(255,255,255,.055);color:#fff}
.custom-labels{width:100%;padding:0 7px}
.custom-labels button{max-width:100%;border-radius:8px}
.manage-labels-button{height:36px;margin:8px 5px 10px;padding:0 8px;border-radius:9px;font-size:9px}
.rail-bottom{font-size:8px;letter-spacing:.08em}
.message-workspace{
  background:linear-gradient(180deg,#111c26,#0f1922);border-right:1px solid #304450
}
.workspace-heading{padding:24px 24px 19px;border-bottom:1px solid #2a3c48}
.workspace-heading:before{left:24px;width:48px;height:3px;border-radius:3px;background:linear-gradient(90deg,var(--ember),rgba(242,154,88,.18))}
.eyebrow{font-size:9px;letter-spacing:.13em;color:#9aabb5}
.workspace-title-row{align-items:center;margin-top:11px}
.workspace-heading h1{font-size:32px;font-weight:850;letter-spacing:-.055em;color:#f7f8f8}
.workspace-subtitle{font:10px Manrope,sans-serif;color:#9aabb5;letter-spacing:.015em}
.workspace-stat span{font:800 8px Manrope,sans-serif;color:#93a5b0;letter-spacing:.09em}
.workspace-stat strong{font-size:18px;font-weight:800;color:#ffd0a8}
.mailbox-selector{gap:8px;padding:11px 13px;border-bottom:1px solid #2b3d49}
.mailbox-select{
  min-height:67px;padding:10px 11px;border:1px solid #2b3e4a;border-radius:13px;
  background:linear-gradient(145deg,#14232e,#111d27);transition:transform .18s,border-color .18s,background .18s
}
.mailbox-select:hover{transform:translateY(-1px);border-color:#536a78}
.mailbox-select:after{height:3px;border-radius:3px;background:var(--ember)}
.mailbox-select[data-mailbox="support"]:after{background:var(--support)}
.mailbox-select.active{border-color:rgba(242,154,88,.45);background:linear-gradient(145deg,rgba(242,154,88,.13),rgba(21,35,45,.96))}
.mailbox-select[data-mailbox="support"].active{border-color:rgba(131,189,209,.45);background:linear-gradient(145deg,rgba(131,189,209,.13),rgba(21,35,45,.96))}
.mailbox-code{width:30px;height:30px;border-radius:9px;font:800 9px "IBM Plex Mono",monospace}
.mailbox-select.active .mailbox-code{border-color:var(--ember);color:#ffd0a8;background:rgba(242,154,88,.08)}
.mailbox-select[data-mailbox="support"].active .mailbox-code{border-color:var(--support);color:#d6f0f8}
.mailbox-text strong{font-size:10px;font-weight:850;letter-spacing:.07em}
.mailbox-text small{font-size:9px;color:#a1b1ba;letter-spacing:0}
.mailbox-count{font-size:10px}
.folder-strip{
  display:flex;align-items:center;gap:5px;padding:10px 13px;
  border-bottom:1px solid #2b3d49;background:rgba(10,17,24,.24);
  overflow-x:auto;scrollbar-width:none
}
.folder-tab{
  min-height:34px;height:34px;padding:0 10px;border:1px solid transparent;border-radius:9px;
  color:#95a5af;font:800 9px Manrope,sans-serif;letter-spacing:.015em;
  transition:background .18s,border-color .18s,color .18s
}
.folder-tab svg{width:14px;height:14px;stroke-width:1.7}
.folder-tab.active{border-color:rgba(242,154,88,.27);background:rgba(242,154,88,.1);color:#ffd0a8}
.folder-tab[data-folder="sent"].active{border-color:rgba(131,189,209,.25);background:rgba(131,189,209,.1);color:#d4edf5}
.folder-tab:hover{background:rgba(255,255,255,.055);color:#fff}
.mobile-custom-labels,.mobile-manage-labels{display:none}
.list-caption{
  height:48px;padding:0 18px;border-bottom:1px solid #2b3d49;
  color:#9baab3;font:800 9px Manrope,sans-serif;letter-spacing:.06em
}
.list-caption-left{display:flex;align-items:center;gap:9px}
.list-caption-left i{width:7px;height:7px;border-radius:50%;background:var(--ember);box-shadow:0 0 0 4px rgba(242,154,88,.1)}
.list-caption-right{display:flex;align-items:center;gap:9px}
.list-order{font:8px "IBM Plex Mono",monospace;color:#8698a4;letter-spacing:.04em}
.filter-switch{margin:0;padding:3px;border:1px solid #314552;border-radius:9px;background:#0b151e}
.filter-tab{height:29px;min-width:42px;padding:0 9px;border-radius:7px;color:#a6b3bb;font:800 9px Manrope,sans-serif;letter-spacing:0}
.filter-tab.active{background:#263946;color:#fff;box-shadow:0 2px 7px rgba(0,0,0,.16)}
.density-toggle{height:31px;padding:0 9px;border-radius:8px;border:1px solid #314552;background:#12212c;color:#aab8c0;font:800 8px Manrope,sans-serif;letter-spacing:.04em}
.thread-list{
  display:flex;flex-direction:column;gap:8px;padding:12px 12px 22px;
  scrollbar-color:#435967 transparent
}
.thread{
  min-height:116px;grid-template-columns:38px 7px minmax(0,1fr) 14px;align-items:center;gap:10px;
  padding:14px 14px;border:1px solid #2d424f;border-radius:14px;
  background:linear-gradient(145deg,#172734 0%,#14212b 100%);
  box-shadow:0 7px 20px rgba(0,0,0,.11);
  transition:transform .18s,border-color .18s,background .18s,box-shadow .18s
}
.thread:after{display:none}
.thread:hover{transform:translateY(-1px);border-color:#557080;background:linear-gradient(145deg,#1b2d3a,#172632);box-shadow:0 10px 24px rgba(0,0,0,.16)}
.thread.selected{border-color:rgba(242,154,88,.52);background:linear-gradient(145deg,rgba(242,154,88,.13),#172631 82%);box-shadow:inset 0 0 0 1px rgba(242,154,88,.07),0 9px 22px rgba(0,0,0,.15)}
.thread.unread .thread-index{border-color:rgba(242,154,88,.5);background:linear-gradient(145deg,rgba(242,154,88,.2),rgba(242,154,88,.06));color:#ffd8b4}
.thread-index{
  width:38px;height:38px;display:grid;place-items:center;padding:0;border:1px solid #3b5361;
  border-radius:12px;background:#1b2d39;color:#cbd7dd;font:800 12px Manrope,sans-serif
}
.thread-signal{align-self:stretch;padding-top:0;align-items:center}
.thread-signal:before{top:-15px;bottom:-15px;background:#354a57}
.thread-signal i{width:7px;height:7px;background:#71838e;box-shadow:0 0 0 4px #172632}
.thread.unread .thread-signal i{background:var(--ember);box-shadow:0 0 0 4px #172632,0 0 13px rgba(242,154,88,.35);animation:unreadSignal 3.6s ease-in-out infinite}
.thread-main{gap:6px;animation:threadArrive .32s both;animation-delay:var(--thread-delay,0ms)}
.thread-top{align-items:center;gap:8px}
.thread-sender{font-size:13px;font-weight:800;color:#f0f4f5}
.thread-date{font:9px "IBM Plex Mono",monospace;color:#99aab4}
.thread-subject{font-size:14px;font-weight:800;line-height:1.3;color:#f8f8f6}
.thread-preview{
  display:-webkit-box;white-space:normal;-webkit-line-clamp:2;-webkit-box-orient:vertical;
  overflow:hidden;color:#a6b5bd;font-size:11px;line-height:1.45
}
.thread-bottom{gap:7px;flex-wrap:wrap;margin-top:2px}
.thread-unread,.thread-read,.thread-tag{font:800 8px Manrope,sans-serif;letter-spacing:.06em}
.thread-unread{color:#ffc18d}
.thread-read{color:#8397a2}
.thread-tag{padding:3px 7px;border-radius:6px;border-color:#415663;color:#afbdc4}
.thread-tag.draft-tag{border-color:rgba(242,154,88,.34);background:rgba(242,154,88,.08);color:#ffd0a8}
.thread-open{font-size:15px;color:#81949f}
.thread:hover .thread-open,.thread.selected .thread-open{color:var(--ember)}
.stream-empty{padding:68px 26px}
.stream-empty-title{font:800 12px Manrope,sans-serif;letter-spacing:.08em;color:#e4edf1}
.stream-empty p{max-width:260px;margin:10px auto;color:#9aabb5;font-size:12px;line-height:1.6}
.list-loading{min-height:160px;font-size:10px;letter-spacing:.08em;color:#a0b0b9}
.mail-splitter{width:9px;background:#0d1821}
.mail-splitter span{background:#496171;border-radius:8px}
.reader{
  background:var(--paper);color:var(--ink);
  --reader-line:var(--paper-line)
}
.reader:before{opacity:.12;background-size:56px 56px;mask-image:radial-gradient(ellipse at 50% 40%,#000,transparent 82%)}
.reader:after{height:2px;background:linear-gradient(90deg,transparent,var(--ember),rgba(131,189,209,.38),transparent);opacity:.85}
.reader-empty{color:var(--ink);animation:srReaderReveal .65s cubic-bezier(.2,.7,.2,1) both}
.reader-hud{height:260px}
.reader-hud:before{border-color:rgba(183,122,76,.18)}
.reader-hud:after{border-color:rgba(87,113,122,.12)}
.hero-mark{filter:drop-shadow(0 10px 25px rgba(35,45,42,.12))}
.reader-wordmark{color:#1b292f;font-size:22px;font-weight:900;letter-spacing:.19em}
.reader-wordmark span{color:#b87445}
.reader-tagline{color:#7c8a87;font:800 9px Manrope,sans-serif;letter-spacing:.14em}
.empty-content{max-width:460px;margin-top:20px}
.empty-content .eyebrow{color:#ad7449}
.empty-content h2{font-size:28px;font-weight:850;line-height:1.12;letter-spacing:-.04em;color:#18262d}
.empty-content p{font-size:13px;line-height:1.7;color:#66767b}
.empty-shortcuts{gap:9px}
.empty-shortcuts span{color:#65767c;font-size:10px}
.empty-shortcuts kbd{padding:4px 7px;border:1px solid #d5dbd4;border-radius:6px;background:#fffdf8;color:#45545a}
.reader-footer{color:#778580;font:800 8px Manrope,sans-serif;letter-spacing:.08em}
.reader-footer i{background:#73ae91;box-shadow:0 0 0 3px rgba(115,174,145,.13)}
.reader-head{
  padding:21px clamp(22px,3vw,38px) 19px;border-bottom:1px solid var(--paper-line);
  background:linear-gradient(180deg,#fbf8f1,#f6f1e8);color:var(--ink)
}
.reader-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;margin-bottom:16px}
.reader-back{
  min-height:42px;display:inline-flex;align-items:center;gap:9px;padding:0 13px;
  border:1px solid #d9d2c7;border-radius:11px;background:#fffdf8;color:#53616a;
  font:800 10px Manrope,sans-serif;letter-spacing:.01em
}
.reader-back:hover{border-color:#be8659;background:#fff7ef;color:#854c20}
.reader-back span:first-child{font-size:15px;color:#b57948}
.reader-path{display:flex;align-items:center;gap:7px;color:#788580;font:800 9px Manrope,sans-serif;letter-spacing:.06em}
.reader-path i{width:7px;height:7px;border-radius:50%;background:#76b596;box-shadow:0 0 0 3px rgba(118,181,150,.14)}
.reader-title-wrap{max-width:980px}
.reader-kicker{color:#8b9690;font:800 9px Manrope,sans-serif;letter-spacing:.1em}
.reader-subject{
  margin:9px 0 9px;color:#18252d;font-size:clamp(25px,2.5vw,34px);
  line-height:1.12;letter-spacing:-.05em;font-weight:850;overflow-wrap:anywhere
}
.reader-from{color:#65747b;font:12px/1.55 Manrope,sans-serif;overflow-wrap:anywhere}
.reader-from span{color:#c18a5c;padding:0 6px}
.reader-toolbar{margin-top:16px;padding-top:14px;border-top:1px solid #e5ded3;display:flex;align-items:center;flex-wrap:wrap;gap:9px}
.reader-tools{display:flex;align-items:center;flex-wrap:wrap;gap:7px;min-width:0;margin-left:auto}
.reader-action{
  min-height:44px;min-width:94px;padding:0 13px;display:inline-flex;align-items:center;justify-content:center;gap:8px;
  border:1px solid #dbd4c9;border-radius:11px;background:#fffdf8;color:#46555d;
  font:800 10px Manrope,sans-serif;white-space:nowrap;transition:transform .16s,border-color .16s,background .16s,color .16s
}
.reader-action svg,.reader-more summary svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.reader-action:hover{transform:translateY(-1px);border-color:#c58c5d;background:#fff7ef;color:#854c20}
.reader-action[hidden]{display:none}
.reader-more{position:relative}
.reader-more summary{
  min-height:44px;min-width:94px;padding:0 13px;display:inline-flex;align-items:center;justify-content:center;gap:8px;
  list-style:none;cursor:pointer;border:1px solid #dbd4c9;border-radius:11px;background:#fffdf8;color:#46555d;font:800 10px Manrope,sans-serif
}
.reader-more summary::-webkit-details-marker{display:none}
.reader-more[open] summary{border-color:#c58c5d;background:#fff7ef;color:#854c20}
.reader-more-menu{
  position:absolute;top:calc(100% + 7px);right:0;z-index:20;width:220px;padding:6px;
  border:1px solid #ded6ca;border-radius:14px;background:#fffdf8;box-shadow:0 18px 42px rgba(38,42,36,.17)
}
.reader-more-menu .reader-action{width:100%;min-width:0;min-height:44px;justify-content:flex-start;padding:0 12px;border:0;border-radius:9px;background:transparent;color:#40515a;font-size:11px}
.reader-more-menu .reader-action:hover{background:#f4eee4}
.message-scroll{
  flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;
  padding:25px clamp(18px,3vw,38px) 30px;background:var(--paper-deep)
}
.message{
  max-width:950px;margin:0 0 17px;padding:22px 24px 24px;
  border:1px solid #e0d8cb;border-radius:18px;background:#fffdf9;
  box-shadow:0 8px 24px rgba(47,39,29,.055);animation:srCardReveal .36s both
}
.message-index{display:none}
.message-head{
  display:grid;grid-template-columns:44px minmax(0,1fr) auto;grid-template-rows:auto auto;
  align-items:center;column-gap:13px;row-gap:9px;margin:0;padding:0 0 14px;border-bottom:1px solid #eee8de;min-width:0
}
.avatar{
  width:44px;height:44px;display:grid;place-items:center;grid-column:1;grid-row:1/3;
  border:1px solid #e6c9ac;border-radius:14px;background:linear-gradient(145deg,#fff0df,#f6e2cb);
  color:#855a38;font:800 12px Manrope,sans-serif
}
.message-ident{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:4px;min-width:0}
.message-name{color:#1d2a31;font-size:14px;font-weight:850;overflow-wrap:anywhere}
.message-address{color:#68777b;font:10px "IBM Plex Mono",monospace;overflow-wrap:anywhere;word-break:break-word}
.message-time{grid-column:3;grid-row:1;justify-self:end;align-self:start;color:#87918b;font:9px "IBM Plex Mono",monospace}
.message-recipient{
  grid-column:2/4;grid-row:2;display:flex;align-items:flex-start;flex-wrap:wrap;gap:7px;
  min-width:0;padding-top:9px;border-top:1px solid #f0e9de
}
.message-recipient span{flex:none;color:#8b9690;font:800 9px Manrope,sans-serif;letter-spacing:.08em}
.message-recipient strong{min-width:0;color:#5e6d70;font:650 11px/1.5 Manrope,sans-serif;overflow-wrap:anywhere;word-break:break-word}
.message-body{padding:20px 2px 3px;color:#26353b;font:15px/1.78 Manrope,sans-serif;overflow-wrap:anywhere}
.message-body pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;color:#26353b;font:14px/1.78 Manrope,sans-serif}
.message-body iframe{display:block;width:100%;max-width:100%;min-height:170px;border:0;background:#fffdf9}
.attachment-strip{display:flex;flex-wrap:wrap;gap:9px;margin:16px 0 0}
.attachment-link{
  min-height:44px;display:inline-flex;align-items:center;gap:8px;padding:0 12px;
  border:1px solid #e0d7ca;border-radius:10px;background:#f9f5ee;color:#5f6c70;font:700 10px Manrope,sans-serif
}
.attachment-link:hover{border-color:#c58c5d;background:#fff7ef;color:#854c20}
.reply-box{
  flex:none;padding:15px clamp(16px,3vw,38px) calc(15px + env(safe-area-inset-bottom));
  border-top:1px solid #ded6ca;background:#f8f4ec
}
.reply-inner{
  max-width:950px;margin:0;padding:15px 17px;border:1px solid #ded6ca;border-radius:15px;
  background:#fffdf9;box-shadow:0 4px 16px rgba(43,36,27,.035)
}
.reply-topline{color:#8b9690;font:800 9px Manrope,sans-serif;letter-spacing:.1em}
.reply-to{margin:10px 0 8px;color:#718087;font:10px Manrope,sans-serif}
.reply-to strong{color:#26353b;font-weight:750}
.reply-box textarea{
  display:block;width:100%;min-height:75px;resize:vertical;margin:8px 0 11px;padding:12px 0;
  border:0;border-top:1px solid #eee7dc;background:transparent;color:#1e2b32;outline:0;
  font:14px/1.65 Manrope,sans-serif
}
.reply-box textarea:focus{border-color:#c58c5d}
.reply-box textarea::placeholder{color:#9a9e96}
.reply-actions{gap:12px}
.reply-all-toggle{font:800 9px Manrope,sans-serif;color:#718087}
.reply-all-toggle input{width:16px;height:16px;accent-color:#b87949}
.send-btn{
  min-height:42px;padding:0 15px;border:1px solid #e8a36b;border-radius:10px;
  background:linear-gradient(115deg,#ffc28b,#f29a58 78%,#dc7b39);color:#26170d;
  font:850 10px Manrope,sans-serif;letter-spacing:.06em
}
.send-btn:hover{filter:brightness(1.04);box-shadow:0 6px 16px rgba(207,124,61,.15)}
.modal-backdrop{background:rgba(5,10,15,.72);backdrop-filter:blur(14px)}
.modal{border:1px solid #3b4f5c;border-radius:19px;background:linear-gradient(155deg,#13212c,#0d151d);box-shadow:0 30px 90px rgba(0,0,0,.42)}
.modal-head{height:66px;padding:0 22px;border-bottom-color:#2e414e}
.modal-head strong{font:850 10px Manrope,sans-serif;letter-spacing:.1em}
.compose{gap:15px;padding:24px}
.compose-label{font:800 10px Manrope,sans-serif;letter-spacing:.04em}
.compose input,.compose textarea{min-height:46px;border:1px solid #354955;border-radius:10px;background:#0a141d;font:13px Manrope,sans-serif}
.compose textarea{min-height:180px}
.compose input:focus,.compose textarea:focus{border-color:var(--ember)}
.compose-foot{flex-wrap:wrap}
.compose-controls{gap:9px}
.compose-secondary{min-height:40px;padding:0 13px;border-radius:9px}
.notification-content,.labels-content{padding:22px}
.notification-intro,.labels-modal-intro{border-radius:13px}
.command-search-row{height:70px;border-radius:19px 19px 0 0}
.command-results{max-height:min(58dvh,520px);overflow:auto}
.command-result,.command-item{min-height:48px}
.toast{
  display:none;right:16px;bottom:16px;left:auto;max-width:min(440px,calc(100vw - 32px));
  padding:13px 17px;border:1px solid #435c69;border-radius:13px;background:#152631;
  color:#f4f6f4;box-shadow:0 12px 35px rgba(0,0,0,.22);font:700 12px Manrope,sans-serif
}
.reader-more-menu #trash-thread{color:#a04c45}
@keyframes srCardReveal{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@keyframes srReaderReveal{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:1160px){
  .command-bar{grid-template-columns:minmax(200px,255px) minmax(0,1fr) auto;gap:13px;padding:0 17px}
  .console-grid{grid-template-columns:70px minmax(330px,40vw) minmax(0,1fr)}
  .mailbox-text small{font-size:8px}
  .reader-head{padding-left:24px;padding-right:24px}
  .message-scroll{padding-left:22px;padding-right:22px}
}
@media(max-width:1040px){.command-context{display:none}}
@media(max-width:840px){
  .command-context{display:none}
  .command-bar{grid-template-columns:minmax(180px,1fr) auto}
  .command-actions{gap:6px}
  .search-console{width:clamp(132px,18vw,178px);height:44px}
  .palette-trigger{display:none}
  .compose-primary{width:44px;min-width:44px;height:44px;padding:0;justify-content:center}
  .compose-primary .compose-label{display:none}
  .console-grid{grid-template-columns:62px minmax(290px,42vw) minmax(0,1fr)}
  .workspace-heading{padding:20px 17px 16px}
  .mailbox-selector{padding:9px;gap:6px}
  .mailbox-select{padding:9px}
  .mailbox-text strong{font-size:9px}
  .folder-strip{gap:3px;padding:8px}
  .folder-tab{padding:0 7px;font-size:8px}
  .thread-list{padding:9px}
  .thread{min-height:110px;padding:12px 11px;grid-template-columns:34px 6px minmax(0,1fr) 12px;gap:8px}
  .thread-sender{font-size:12px}
  .thread-subject{font-size:13px}
  .thread-preview{font-size:10px}
  .reader-subject{font-size:25px}
}
@media(max-width:640px){
  .app{min-height:0;height:100dvh}
  .command-bar{
    height:64px;flex-basis:64px;grid-template-columns:minmax(0,1fr) auto;gap:7px;
    padding:0 12px;position:relative
  }
  .brand-emblem{width:42px;height:42px;flex-basis:42px}
  .brand-emblem .sonalit-sigil{width:41px;height:40px}
  .brand-copy{gap:4px}
  .brand-name{font-size:12px;letter-spacing:.12em}
  .brand-meta{font-size:8px;letter-spacing:.06em}
  .command-actions{gap:5px}
.search-console{width:44px;height:44px;padding:0;justify-content:center;border:1px solid transparent;background:transparent}
  .search-console:focus-within{width:min(43vw,180px);padding:0 9px;border-color:#9b673a}
  .search-console svg{width:18px;height:18px}
  .search-console input{display:none}
  .search-console:focus-within input{display:block;width:100%;font-size:11px}
  .command-action{width:44px;height:44px;border-radius:11px}
  .palette-trigger{display:none}
  .compose-primary{width:44px;min-width:44px;height:44px;padding:0;justify-content:center;border-radius:12px}
  .compose-primary .compose-label{display:none}
  .compose-primary .plus{font-size:22px}
  .console-grid{display:block;position:relative;overflow:hidden}
  .nav-rail{display:none}
  .message-workspace{position:absolute;inset:0;width:100%;height:100%;border:0;overflow:hidden}
  .workspace-heading{padding:15px 15px 12px}
  .workspace-heading:before{left:15px;width:42px}
  .workspace-title-row{margin-top:8px}
  .workspace-heading h1{font-size:27px}
  .workspace-subtitle{margin-top:5px;font-size:11px}
  .workspace-stat span{font-size:8px}
  .workspace-stat strong{font-size:16px}
  .mailbox-selector{gap:7px;padding:9px 12px}
  .mailbox-select{min-height:59px;padding:8px 9px;border-radius:11px;gap:7px}
  .mailbox-code{width:27px;height:27px;font-size:8px}
  .mailbox-text{gap:3px}
  .mailbox-text strong{font-size:9px}
  .mailbox-text small{font-size:8px}
  .mailbox-count{font-size:9px}
  .folder-strip{
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;
    padding:10px 12px;border-bottom:1px solid #2b3d49;overflow:visible
  }
  .folder-tab{
    width:100%;min-width:0;min-height:44px;height:44px;justify-content:flex-start;gap:7px;
    padding:0 9px;border:1px solid #2b3f4c;border-radius:10px;background:#14222d;
    font:800 9px Manrope,sans-serif;letter-spacing:0
  }
  .folder-tab svg{width:15px;height:15px;flex:none}
  .folder-tab.active{border-color:rgba(242,154,88,.43);background:linear-gradient(140deg,rgba(242,154,88,.17),rgba(242,154,88,.06));color:#ffd5b0}
  .folder-tab[data-folder="sent"].active{border-color:rgba(131,189,209,.42);background:rgba(131,189,209,.12);color:#d7f1f8}
  .mobile-custom-labels{display:flex;grid-column:1/3;min-width:0;align-items:center;flex-wrap:wrap;gap:5px}
  .mobile-manage-labels{display:block;grid-column:3;min-width:0;min-height:44px;height:44px;padding:0 6px;border:1px dashed #536976;border-radius:10px;background:transparent;color:#becbd1;font:800 9px Manrope,sans-serif}
  .mobile-label{min-height:40px;height:40px;padding:0 8px;border-radius:8px;font-size:9px}
  .labels-none-mobile{font-size:10px}
  .list-caption{height:47px;padding:0 13px}
  .list-caption-left{font-size:9px}
  .list-caption-right{gap:6px}
  .list-order{display:none}
  .filter-switch{gap:2px;padding:3px}
  .filter-tab{min-width:42px;height:29px;padding:0 8px;font-size:9px}
  .density-toggle{height:30px;padding:0 8px;font-size:8px}
  .thread-list{gap:8px;padding:9px 10px 18px}
  .thread{
    min-height:112px;grid-template-columns:34px 6px minmax(0,1fr) 12px;
    gap:8px;padding:13px 11px;border-radius:13px
  }
  .thread-index{width:34px;height:34px;border-radius:11px;font-size:11px}
  .thread-sender{font-size:12px}
  .thread-date{font-size:9px}
  .thread-subject{font-size:13px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .thread-preview{font-size:10px;line-height:1.4;-webkit-line-clamp:1}
  .thread-bottom{gap:5px}
  .thread-unread,.thread-read,.thread-tag{font-size:8px}
  .thread-open{font-size:13px}
  .reader{display:none;position:absolute;inset:0;width:100%;height:100%;z-index:8;overflow:hidden}
  .console-grid.show-reader .message-workspace{display:none}
  .console-grid.show-reader .reader{display:flex}
  .reader-empty{padding:14px}
  .reader-hud{height:185px;width:100%;margin-bottom:0}
  .hero-mark{width:160px;max-height:150px}
  .reader-wordmark{font-size:18px}
  .reader-tagline{font-size:8px}
  .empty-content{margin-top:18px}
  .empty-content h2{font-size:23px}
  .empty-content p{font-size:12px}
  .reader-footer{left:13px;right:13px;bottom:12px;font-size:7px}
  .reader-head{padding:13px 13px 14px}
  .reader-topbar{margin-bottom:12px}
  .reader-back{min-height:44px;padding:0 10px;font-size:10px}
  .reader-path{display:none}
  .reader-title-wrap{max-width:100%}
  .reader-kicker{font-size:8px}
  .reader-subject{margin:7px 0;font-size:23px}
  .reader-from{font-size:11px}
  .reader-toolbar{margin-top:12px;padding-top:10px;gap:7px}
  .reader-tools{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;margin:0}
  .reader-action{width:100%;min-width:0;min-height:50px;height:auto;padding:7px 3px;flex-direction:column;gap:4px;border-radius:10px;font-size:9px}
  .reader-action svg,.reader-more summary svg{width:17px;height:17px}
  .reader-more{min-width:0}
  .reader-more summary{min-height:50px;width:100%;min-width:0;padding:7px 3px;flex-direction:column;gap:4px;border-radius:10px;font-size:9px}
  .reader-more-menu{top:calc(100% + 6px);right:0;width:min(230px,calc(100vw - 28px))}
  .reader-more-menu .reader-action{min-height:44px;flex-direction:row;justify-content:flex-start;padding:0 10px;font-size:11px}
  .message-scroll{padding:12px 10px}
  .message{padding:16px 14px;border-radius:14px}
  .message-head{grid-template-columns:36px minmax(0,1fr);grid-template-rows:auto auto;gap:8px}
  .avatar{width:36px;height:36px;grid-row:1;grid-column:1}
  .message-ident{grid-row:1;grid-column:2}
  .message-time{grid-row:2;grid-column:2;justify-self:start;margin:0;font-size:9px}
  .message-recipient{grid-column:1/-1;grid-row:3;padding-top:9px}
  .message-recipient strong{font-size:10px}
  .message-name{font-size:13px}
  .message-address{font-size:9px}
  .message-body{padding:16px 0 2px;font-size:14px;line-height:1.72}
  .message-body pre{font-size:14px;line-height:1.72}
  .attachment-link{width:100%;font-size:10px}
  .reply-box{padding:10px 10px calc(10px + env(safe-area-inset-bottom))}
  .reply-inner{padding:12px;border-radius:12px}
  .reply-topline{font-size:8px}
  .reply-inner textarea{min-height:66px;font-size:13px}
  .reply-actions{gap:8px;flex-wrap:wrap}
  .reply-actions .hint{display:none}
  .reply-all-toggle{font-size:8px}
  .send-btn{min-height:44px;font-size:10px}
  .modal-backdrop{padding:10px}
  .modal{width:100%;max-height:calc(100dvh - 20px);overflow:auto;border-radius:16px}
  .modal-head{height:60px;padding:0 15px}
  .compose{padding:15px;gap:12px}
  .compose-label{font-size:9px}
  .compose input,.compose textarea{min-height:44px;font-size:13px}
  .compose textarea{min-height:130px}
  .compose-foot{align-items:flex-start;flex-direction:column}
  .compose-controls{width:100%;justify-content:flex-end}
  .notification-content,.labels-content{padding:15px}
  .notification-channel-row{grid-template-columns:minmax(0,1fr) auto;gap:8px}
  .tone-test{grid-column:1/-1;justify-self:start}
}
@media(max-width:380px){
  .command-bar{padding:0 9px}
  .brand-emblem{width:37px;height:38px;flex-basis:37px}
  .brand-emblem .sonalit-sigil{width:37px;height:36px}
  .brand-name{font-size:10px}
  .brand-meta{font-size:7px}
  .command-action{width:44px;height:44px}
  .compose-primary{width:44px;min-width:44px;height:44px}
  .workspace-heading{padding-left:12px;padding-right:12px}
  .mailbox-selector{padding-left:9px;padding-right:9px}
  .mailbox-text small{font-size:7px}
  .folder-strip{gap:5px;padding:8px}
  .folder-tab{min-height:44px;height:44px;gap:5px;padding:0 6px;font-size:8px}
  .folder-tab svg{width:13px;height:13px}
  .mobile-manage-labels{font-size:8px}
  .thread-list{padding:8px}
  .thread{grid-template-columns:31px 5px minmax(0,1fr) 9px;gap:6px;padding:11px 9px}
  .thread-index{width:31px;height:31px;font-size:10px}
  .thread-sender{font-size:11px}
  .thread-subject{font-size:12px}
  .thread-preview{font-size:9px}
  .reader-subject{font-size:21px}
  .reader-tools{grid-template-columns:repeat(4,minmax(0,1fr))}
  .reader-action,.reader-more summary{font-size:8px}
  .message-scroll{padding:10px 8px}
  .message{padding:13px 12px}
  .reply-box{padding-left:8px;padding-right:8px}
}
@media(prefers-reduced-motion:reduce){
  *,*:before,*:after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}

/* Collapsible mobile folder navigation */
@media(max-width:640px){
  .folder-strip{
    display:flex;flex-direction:column;align-items:stretch;gap:0;
    padding:8px 12px;border-bottom:1px solid #2b3d49;
    background:rgba(10,17,24,.34);overflow:visible
  }
  .folder-disclosure{
    width:100%;min-width:0;min-height:48px;display:grid;
    grid-template-columns:22px minmax(0,1fr) auto 18px;align-items:center;gap:10px;
    padding:0 12px;border:1px solid #344b59;border-radius:12px;
    background:linear-gradient(145deg,#192c39,#14232e);
    color:#eaf0f2;text-align:left;
    transition:border-color .18s,background .18s,box-shadow .18s
  }
  .folder-disclosure:focus-visible{outline:3px solid rgba(242,154,88,.62);outline-offset:3px}
  .folder-disclosure[aria-expanded="true"]{
    border-color:rgba(242,154,88,.48);background:linear-gradient(145deg,#1c303d,#172733);
    box-shadow:0 5px 16px rgba(0,0,0,.12)
  }
  .folder-disclosure-icon{width:20px;height:20px;fill:none;stroke:#f2aa70;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
  .folder-disclosure-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
  .folder-disclosure-copy strong{font:850 9px Manrope,sans-serif;letter-spacing:.11em;color:#eaf0f2}
  .folder-disclosure-copy small{font:10px Manrope,sans-serif;color:#9aabb5}
  .folder-current{
    max-width:100px;padding:6px 9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
    border:1px solid rgba(242,154,88,.28);border-radius:8px;
    background:rgba(242,154,88,.09);color:#ffd2ad;
    font:800 10px Manrope,sans-serif
  }
  .folder-disclosure-chevron{
    width:17px;height:17px;fill:none;stroke:#c1cdd3;stroke-width:1.8;
    stroke-linecap:round;stroke-linejoin:round;
    transition:transform .22s cubic-bezier(.2,.7,.2,1)
  }
  .folder-disclosure[aria-expanded="true"] .folder-disclosure-chevron{transform:rotate(180deg)}
  .folder-options{
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;
    max-height:0;padding-top:0;overflow:hidden;opacity:0;visibility:hidden;
    transition:max-height .24s cubic-bezier(.2,.7,.2,1),opacity .18s,padding-top .18s,visibility .18s
  }
  .folder-strip.is-expanded .folder-options{
    max-height:280px;padding-top:8px;opacity:1;visibility:visible
  }
  .folder-options>.folder-tab{
    width:100%;min-width:0;min-height:44px;height:44px;justify-content:center;gap:6px;
    padding:0 5px;border:1px solid #2d4350;border-radius:10px;
    background:#14232e;color:#aebcc4;font:800 9px Manrope,sans-serif;letter-spacing:0
  }
  .folder-options>.folder-tab svg{width:15px;height:15px;flex:none}
  .folder-options>.folder-tab.active{
    border-color:rgba(242,154,88,.43);
    background:linear-gradient(140deg,rgba(242,154,88,.17),rgba(242,154,88,.06));
    color:#ffd5b0
  }
  .folder-options>.folder-tab[data-folder="sent"].active{
    border-color:rgba(131,189,209,.42);background:rgba(131,189,209,.12);color:#d7f1f8
  }
  .folder-options>.mobile-custom-labels{grid-column:1/3;min-width:0;align-items:center;flex-wrap:wrap;gap:5px}
  .folder-options>.mobile-manage-labels{grid-column:3;min-width:0;min-height:44px;height:44px;padding:0 6px;border-radius:10px}
}
@media(max-width:380px){
  .folder-disclosure{grid-template-columns:20px minmax(0,1fr) auto 16px;gap:8px;padding:0 9px}
  .folder-current{max-width:82px;font-size:9px;padding:6px 7px}
  .folder-options{gap:5px}
  .folder-options>.folder-tab{gap:4px;font-size:8px}
}
@media(prefers-reduced-motion:reduce){
  .folder-disclosure,.folder-disclosure-chevron,.folder-options{transition:none!important}
}


/* Four-column desktop message split. */
@media(min-width:1161px){
 .console-grid{grid-template-columns:78px minmax(320px,var(--mail-list-width,390px)) 12px minmax(420px,1fr)}
 .mail-splitter{width:12px;min-width:12px;cursor:col-resize}
}
@media(max-width:1160px) and (min-width:841px){
 .console-grid{grid-template-columns:68px minmax(300px,var(--mail-list-width,390px)) 12px minmax(340px,1fr)}
 .mail-splitter{width:12px;min-width:12px}
}
@media(max-width:840px) and (min-width:641px){
 .console-grid{grid-template-columns:58px minmax(260px,var(--mail-list-width,330px)) 12px minmax(260px,1fr)}
 .mail-splitter{width:12px;min-width:12px}
}
@media(max-width:640px){.mail-splitter{display:none}}

/* DESKTOP REJUVENATION — labelled navigation, balanced three-pane workspace, readable mail records */
@media(min-width:641px){
 :root{
  --void:#0b1219;--black:#111c25;--graphite:#172530;--panel:#1a2a35;
  --line:#2d414d;--silver:#f1f5f6;--muted:#9eafb8;
  --ember:#f2a36a;--ember-bright:#ffc18f;--support:#8fc7d8;
  --paper:#fbfaf7;--paper-deep:#f1f0eb;--paper-line:#e2e0d9;
  --ink:#1d2a31;--ink-muted:#68777c;
 }
 .app{height:100dvh;min-height:0}
 .command-bar{
  height:72px;flex-basis:72px;grid-template-columns:minmax(220px,270px) minmax(130px,1fr) auto;
  gap:20px;padding:0 22px;background:linear-gradient(180deg,#101a23,#0e171f);
  border-bottom:1px solid #2b3e49
 }
 .brand-lockup{gap:11px}
 .brand-emblem{width:46px;height:46px;flex-basis:46px}
 .brand-emblem .sonalit-sigil{width:45px;height:44px}
 .brand-name{font-size:15px;letter-spacing:.13em}
 .brand-meta{font-size:9px;letter-spacing:.095em}
 .command-context{gap:12px;justify-content:center}
 .context-code,.session-state{font-size:10px;letter-spacing:.07em}
 .command-actions{gap:8px}
 .search-console{width:clamp(190px,19vw,270px);height:42px;border-radius:11px}
 .search-console input{font-size:13px}
 .command-action{width:42px;height:42px;border-radius:11px}
 .compose-primary{height:43px;min-width:158px;border-radius:11px;font-size:11px}
 .console-grid{
  grid-template-columns:248px minmax(340px,var(--mail-list-width,420px)) 10px minmax(420px,1fr);
  background:#101a23
 }
 .nav-rail{
  display:flex;flex-direction:column;align-items:stretch;min-width:0;overflow-y:auto;overscroll-behavior:contain;
  padding:20px 13px 14px;background:linear-gradient(180deg,#14222c,#111c25);
  border-right:1px solid #2c414e;scrollbar-width:thin;scrollbar-color:#425866 transparent
 }
 .rail-brand{gap:11px;margin:0 0 23px;padding:0 8px}
 .rail-brand-mark{width:39px;height:39px}
 .rail-brand-mark .sonalit-sigil{width:38px;height:38px}
 .rail-brand strong{font-size:10px;letter-spacing:.09em}
 .rail-brand small{font-size:8px;letter-spacing:.045em}
 .rail-label{margin:0 10px 9px;color:#92a4ae;font-size:10px;letter-spacing:.105em}
 .rail-channels{display:grid;grid-template-columns:1fr;gap:6px;padding:0 2px}
 .rail-channel{
  position:relative;width:100%;height:66px;display:grid;
  grid-template-columns:38px minmax(0,1fr) auto;grid-template-rows:1fr 1fr;
  align-items:center;justify-items:start;gap:0 10px;padding:8px 10px;
  border:1px solid transparent;border-radius:12px;text-align:left;color:#c4d0d6
 }
 .rail-channel:before{left:-8px;top:12px;bottom:12px;width:3px}
 .rail-channel span:first-child{
  width:36px;height:36px;display:grid;place-items:center;grid-column:1;grid-row:1/3;
  border:1px solid #405663;border-radius:10px;background:#22343f;font-size:13px
 }
 .rail-channel .channel-name{grid-column:2;grid-row:1;align-self:end;font-size:13px;font-weight:800;letter-spacing:0}
 .rail-channel small{display:block;grid-column:2;grid-row:2;align-self:start;margin-top:3px;overflow:hidden;
  max-width:100%;color:#9aabb4;font:10px Manrope,sans-serif;text-overflow:ellipsis;white-space:nowrap}
 .rail-channel .channel-count:empty{display:none}
 .rail-channel .channel-count{grid-column:3;grid-row:1/3;align-self:center;min-width:20px;padding:4px 6px;border-radius:7px;
  background:#293b46;color:#f3c39b;text-align:center;font:800 10px Manrope,sans-serif}
 .rail-channel.active{border-color:rgba(242,163,106,.34);background:linear-gradient(110deg,rgba(242,163,106,.14),rgba(242,163,106,.035))}
 .rail-channel[data-mailbox="support"].active{border-color:rgba(143,199,216,.35);background:linear-gradient(110deg,rgba(143,199,216,.14),rgba(143,199,216,.035))}
 .rail-channel[data-mailbox="support"].active span:first-child{border-color:rgba(143,199,216,.42);background:rgba(143,199,216,.12);color:#c8eaf3}
 .rail-divider{width:calc(100% - 16px);height:1px;flex:none;margin:18px 8px 15px;background:#344a57}
 .rail-folder{
  width:100%;height:43px;display:flex;align-items:center;justify-content:flex-start;
  gap:12px;margin:2px 0;padding:0 12px;border:1px solid transparent;border-radius:10px;
  color:#bdc9cf;text-align:left
 }
 .rail-folder svg{width:19px;height:19px;flex:none;stroke-width:1.7}
 .rail-folder .folder-name{display:block;font:650 13px Manrope,sans-serif;letter-spacing:0}
 .rail-folder .folder-count{margin-left:auto;color:#ffd0a8;font:800 11px Manrope,sans-serif}
 .rail-folder.active{border-color:rgba(242,163,106,.22);background:rgba(242,163,106,.1);color:#ffd2ae}
 .rail-folder:hover{background:rgba(255,255,255,.055);color:#fff}
 .label-rail-divider{margin-top:18px}
 .custom-labels{width:100%;align-items:stretch;padding:0 2px}
 .label-folder{width:100%;height:37px;justify-content:flex-start;gap:11px;padding:0 12px;border-radius:9px}
 .label-folder .folder-name{display:block;max-width:155px;color:#b8c6cc;font-size:12px}
 .labels-none{padding:6px 12px;font-size:11px}
 .manage-labels-button{width:calc(100% - 8px);height:39px;margin:7px 4px 12px;padding:0 11px;border-radius:9px;font-size:11px}
 .rail-bottom{
  position:sticky;bottom:0;display:flex;flex-direction:column;align-items:flex-start;gap:6px;
  margin-top:auto;padding:13px 11px 4px;border-top:1px solid #30434e;background:linear-gradient(180deg,rgba(17,28,37,.92),#111c25);
  color:#94a5ae;font-size:9px;letter-spacing:.065em
 }
 .rail-bottom strong{color:#dbe4e8;font-size:9px;letter-spacing:.11em}
 .mailbox-selector,.folder-strip{display:none!important}
 .message-workspace{min-width:0;background:linear-gradient(180deg,#172530,#15232d);border-right:1px solid #344954}
 .workspace-heading{padding:21px 23px 17px;border-bottom:1px solid #30434e}
 .workspace-heading:before{left:23px;width:42px;height:3px}
 .workspace-title-row{margin-top:8px}
 .workspace-heading h1{font-size:30px;letter-spacing:-.045em}
 .workspace-subtitle{margin-top:5px;font-size:12px}
 .workspace-stat span{font-size:9px}
 .workspace-stat strong{font-size:20px}
 .list-caption{height:51px;padding:0 18px;font-size:10px}
 .list-caption-left{font-size:10px;gap:10px}
 .list-caption-right{gap:8px}
 .list-order{font-size:9px}
 .filter-tab{height:31px;min-width:46px;font-size:10px}
 .density-toggle{height:31px;font-size:9px}
 .thread-list{gap:5px;padding:10px 11px 26px}
 .thread{
  min-height:99px;grid-template-columns:38px 7px minmax(0,1fr) 12px;gap:10px;
  padding:12px 13px;border:1px solid #304652;border-radius:12px;
  background:linear-gradient(145deg,#1c2d38,#192a35);box-shadow:0 4px 13px rgba(0,0,0,.1)
 }
 .thread:hover{transform:translateY(-1px);border-color:#617987;background:linear-gradient(145deg,#223641,#1b2d38);box-shadow:0 8px 18px rgba(0,0,0,.14)}
 .thread.selected{border-color:rgba(242,163,106,.56);background:linear-gradient(115deg,rgba(242,163,106,.14),#1b2c37 75%);box-shadow:inset 0 0 0 1px rgba(242,163,106,.08),0 5px 16px rgba(0,0,0,.12)}
 .thread-index{width:36px;height:36px;border-radius:10px;font-size:12px}
 .thread-sender{font-size:14px;font-weight:800}
 .thread-date{font-size:10px}
 .thread-subject{font-size:15px;font-weight:800;line-height:1.35}
 .thread-preview{font-size:12px;line-height:1.45;color:#adbbc2;-webkit-line-clamp:1}
 .thread-bottom{gap:7px;margin-top:2px}
 .thread-unread,.thread-read,.thread-tag{font-size:9px}
 .stream-empty{padding:54px 22px}
 .stream-empty-title{font-size:13px}
 .stream-empty p{font-size:13px}
 .mail-splitter{width:10px;min-width:10px;background:#111c25;cursor:col-resize}
 .mail-splitter:before{left:4px;background:linear-gradient(180deg,transparent,#445a66 12%,#445a66 88%,transparent)}
 .mail-splitter span{width:3px;height:46px;background:#657984}
 .mail-splitter:hover span,.mail-splitter:focus-visible span{height:60px;background:#f2a36a}
 .reader{min-width:0;background:#fbfaf7;color:#1d2a31}
 .reader-empty{color:#1d2a31}
 .reader-hud{height:166px}
 .reader-hud:before{inset:20px 18% 8px}
 .reader-hud:after{inset:35px 24% 23px}
 .hero-mark{width:132px;max-height:126px;opacity:.92}
 .reader-wordmark{font-size:21px;letter-spacing:.17em}
 .reader-tagline{font-size:10px;letter-spacing:.11em}
 .empty-content{max-width:540px;margin-top:22px}
 .empty-content h2{font-size:30px;letter-spacing:-.045em}
 .empty-content p{font-size:14px;line-height:1.75}
 .empty-shortcuts{gap:12px;margin-top:18px}
 .empty-shortcuts span{font-size:11px}
 .reader-head{padding:24px clamp(25px,3.1vw,48px) 20px;background:linear-gradient(180deg,#fffefa,#fbfaf7)}
 .reader-topbar{margin-bottom:18px}
 .reader-kicker{font-size:10px}
 .reader-subject{font-size:clamp(26px,2.2vw,36px);line-height:1.15}
 .reader-from{font-size:13px}
 .reader-toolbar{margin-top:18px;padding-top:15px;gap:10px}
 .reader-action,.reader-more summary{min-height:44px;min-width:98px;font-size:11px}
 .message-scroll{padding:30px clamp(25px,3.1vw,48px) 38px;background:#f2f1ec}
 .message{max-width:1080px;margin-bottom:18px;padding:27px 29px 29px;border-radius:16px;background:#fffefa;box-shadow:0 5px 18px rgba(39,43,39,.045)}
 .message-name{font-size:15px}
 .message-address{font-size:11px}
 .message-time{font-size:10px}
 .message-recipient strong{font-size:12px}
 .message-body{padding:22px 3px 4px;font-size:16px;line-height:1.8}
 .message-body pre{font-size:15px;line-height:1.8}
 .message-body iframe{min-height:220px}
 .attachment-link{font-size:11px}
 .reply-box{padding:17px clamp(25px,3.1vw,48px) calc(17px + env(safe-area-inset-bottom));background:#fbfaf7}
 .reply-inner{max-width:1080px;padding:17px 20px;border-radius:14px}
 .reply-topline{font-size:10px}
 .reply-to{font-size:12px}
 .reply-box textarea{min-height:86px;font-size:15px}
 .reply-all-toggle{font-size:10px}
 .send-btn{min-height:44px;font-size:11px}
}
@media(max-width:1160px) and (min-width:841px){
 .console-grid{grid-template-columns:212px minmax(300px,var(--mail-list-width,390px)) 10px minmax(300px,1fr)}
 .nav-rail{padding:17px 10px 12px}
 .rail-brand{gap:8px;padding:0 5px}
 .rail-brand-mark{width:34px;height:34px}
 .rail-brand-mark .sonalit-sigil{width:33px;height:33px}
 .rail-brand strong{font-size:9px}
 .rail-brand small{font-size:7px}
 .rail-channel{height:61px;grid-template-columns:34px minmax(0,1fr) auto;column-gap:8px;padding:7px 8px}
 .rail-channel span:first-child{width:32px;height:32px}
 .rail-channel .channel-name{font-size:12px}
 .rail-channel small{font-size:9px}
 .rail-folder{height:40px;gap:10px;padding:0 9px}
 .rail-folder .folder-name{font-size:12px}
 .label-folder{height:35px}
 .label-folder .folder-name{font-size:11px}
 .manage-labels-button{height:36px;font-size:10px}
 .workspace-heading{padding:19px 18px 15px}
 .workspace-heading h1{font-size:27px}
 .thread{min-height:94px;padding:11px 10px;grid-template-columns:34px 6px minmax(0,1fr) 10px;gap:8px}
 .thread-index{width:33px;height:33px}
 .thread-sender{font-size:13px}
 .thread-subject{font-size:14px}
 .thread-preview{font-size:11px}
 .reader-head{padding:19px 20px 17px}
 .reader-subject{font-size:26px}
 .reader-tools{gap:6px}
 .reader-action,.reader-more summary{min-width:82px;padding:0 9px;font-size:10px}
 .message-scroll{padding:22px 20px 28px}
 .message{padding:22px 23px}
 .reply-box{padding:13px 20px}
}
@media(max-width:1040px) and (min-width:841px){
 .command-context{display:none}
 .command-bar{grid-template-columns:minmax(190px,250px) minmax(0,1fr);gap:14px;padding:0 16px}
 .command-actions{justify-content:flex-end}
 .brand-meta{font-size:8px}
}
@media(max-width:840px) and (min-width:641px){
 .command-context{display:none}
 .command-bar{height:66px;flex-basis:66px;grid-template-columns:minmax(170px,1fr) auto;gap:10px;padding:0 12px}
 .brand-emblem{width:42px;height:42px;flex-basis:42px}
 .brand-emblem .sonalit-sigil{width:41px;height:40px}
 .brand-name{font-size:13px;letter-spacing:.11em}
 .brand-meta{font-size:8px}
 .command-actions{gap:5px}
 .search-console{width:clamp(118px,18vw,160px);height:40px}
 .command-action{width:40px;height:40px}
 .compose-primary{min-width:44px;width:44px;height:40px;padding:0;justify-content:center}
 .compose-primary .compose-label{display:none}
 .console-grid{grid-template-columns:66px minmax(260px,var(--mail-list-width,320px)) 8px minmax(260px,1fr)}
 .nav-rail{align-items:center;padding:13px 6px 10px;overflow-y:auto}
 .rail-brand{justify-content:center;margin:0 0 15px;padding:0}
 .rail-brand>div:not(.rail-brand-mark){display:none}
 .rail-brand-mark{width:39px;height:39px}
 .rail-brand-mark .sonalit-sigil{width:38px;height:38px}
 .rail-label{display:none}
 .rail-channels{width:100%;justify-items:center;gap:6px;padding:0}
 .rail-channel{width:48px;height:49px;display:flex;align-items:center;justify-content:center;padding:5px;border-radius:11px}
 .rail-channel:before{left:-6px;top:9px;bottom:9px}
 .rail-channel span:first-child{width:31px;height:31px;display:grid;place-items:center;margin:0}
 .rail-channel .channel-name,.rail-channel small,.rail-channel .channel-count{display:none}
 .rail-divider{width:34px;margin:13px 0}
 .rail-folder{width:48px;height:44px;justify-content:center;padding:0;margin:2px 0}
 .rail-folder .folder-name,.rail-folder .folder-count{display:none}
 .rail-folder svg{width:19px;height:19px}
 .label-rail-divider{margin-top:13px}
 .custom-labels{width:48px;align-items:center;padding:0;gap:4px}
 .label-folder{width:43px;height:39px;justify-content:center;padding:0}
 .label-folder .folder-name,.labels-none{display:none}
 .manage-labels-button{width:43px;height:38px;margin:5px 0;padding:0;font-size:0;text-align:center}
 .manage-labels-button:before{content:"＋";font-size:19px}
 .rail-bottom{align-items:center;width:100%;padding:9px 0 2px;font-size:6px}
 .rail-bottom strong{font-size:6px;letter-spacing:.04em}
 .workspace-heading{padding:16px 13px 13px}
 .workspace-heading h1{font-size:23px}
 .workspace-subtitle{font-size:10px}
 .workspace-stat span{font-size:7px}
 .workspace-stat strong{font-size:16px}
 .list-caption{height:45px;padding:0 10px}
 .list-caption-left{font-size:9px}
 .list-caption-right{gap:5px}
 .list-order{display:none}
 .filter-tab{height:28px;min-width:39px;padding:0 7px;font-size:8px}
 .density-toggle{height:28px;padding:0 6px;font-size:7px}
 .thread-list{gap:5px;padding:8px 7px 18px}
 .thread{min-height:91px;grid-template-columns:29px 5px minmax(0,1fr) 8px;gap:6px;padding:9px 7px;border-radius:10px}
 .thread-index{width:29px;height:29px;border-radius:8px;font-size:10px}
 .thread-sender{font-size:11px}
 .thread-date{font-size:8px}
 .thread-subject{font-size:12px}
 .thread-preview{font-size:10px}
 .thread-unread,.thread-read,.thread-tag{font-size:7px}
 .reader-head{padding:14px 13px}
 .reader-back{min-height:38px}
 .reader-subject{font-size:21px}
 .reader-from{font-size:10px}
 .reader-toolbar{margin-top:11px;padding-top:10px;gap:5px}
 .reader-tools{gap:4px}
 .reader-action,.reader-more summary{min-width:0;min-height:38px;padding:0 6px;font-size:9px}
 .message-scroll{padding:13px 11px}
 .message{padding:15px 13px}
 .message-name{font-size:12px}
 .message-address,.message-time{font-size:9px}
 .message-body{padding:14px 0 2px;font-size:14px;line-height:1.7}
 .message-body pre{font-size:13px}
 .reply-box{padding:9px 10px}
 .reply-inner{padding:10px}
 .reply-box textarea{min-height:62px;font-size:13px}
 .reply-actions .hint{display:none}
 .send-btn{min-height:39px}
 .mail-splitter{width:8px;min-width:8px}
 .mail-splitter:before{left:3px}
}


/* Message reading canvas — consistent body typography, responsive HTML and complete-height rendering */
@media(min-width:641px){
 .message-body{min-width:0;padding:23px 4px 6px;color:#26353b}
 .message-body iframe.message-html-frame{
  display:block;width:100%;height:260px;min-height:260px;border:0;border-radius:10px;
  background:#fffefa;overflow:hidden
 }
 .message-body .message-plain{
  max-width:76ch;margin:0 auto;padding:10px 5px 18px;color:#26353b;
  font:16px/1.88 Manrope,"Segoe UI",Arial,sans-serif;white-space:pre-wrap;
  overflow-wrap:anywhere;word-break:normal
 }
 .message{padding-bottom:30px}
}
@media(max-width:640px){
 .message-body{min-width:0;padding:15px 0 4px}
 .message-body iframe.message-html-frame{
  display:block;width:100%;height:240px;min-height:240px;border:0;border-radius:9px;
  background:#fffefa;overflow:hidden
 }
 .message-body .message-plain{
  max-width:76ch;margin:0 auto;padding:5px 2px 12px;color:#26353b;
  font:14px/1.8 Manrope,"Segoe UI",Arial,sans-serif;white-space:pre-wrap;
  overflow-wrap:anywhere;word-break:normal
 }
}

/* Sonalit Mail — Atelier visual system */
:root{color-scheme:light;--void:#f2f1eb;--black:#fffefa;--graphite:#f8f7f2;--panel:#fffefa;--line:#e1e2d9;--silver:#26332d;--muted:#6e7a73;--ember:#bd693c;--green:#6e947d;--paper:#fffefa;--paper-deep:#f6f5ef;--paper-line:#e4e3da;--ink:#202c26}
html,body{background:var(--void);color:var(--ink);font-family:"Manrope","Segoe UI",sans-serif}
button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #bd693c;outline-offset:2px}
.app{background:var(--void);min-height:480px}
.command-bar{height:72px;flex-basis:72px;grid-template-columns:230px minmax(0,1fr) auto;gap:22px;padding:0 26px;border-bottom:1px solid #e1e1d8;background:#fffefa}
.command-bar:after{left:26px;width:42px;height:2px;background:#bd693c;box-shadow:none}
.brand-lockup{gap:11px}.brand-emblem{width:42px;height:42px;flex-basis:42px}.brand-emblem:before{display:none}
.brand-emblem .sonalit-sigil{width:40px;height:40px;mix-blend-mode:multiply;filter:contrast(1.08) saturate(.78)}
.brand-name{color:#1e2b25;font-size:15px;font-weight:850;letter-spacing:.13em}.brand-name span{color:#bd693c;font-weight:650}
.brand-meta{color:#78837c;font:700 9px/1.2 "Manrope",sans-serif;letter-spacing:.08em}
.command-context{display:none}.command-actions{gap:8px}
.search-console{width:clamp(220px,25vw,360px);height:42px;padding:0 14px;border:1px solid #e0e1d9;border-radius:10px;background:#f7f6f1}
.search-console:focus-within{border-color:#be845f;background:#fffefa;box-shadow:0 0 0 3px rgba(189,105,60,.09)}
.search-console svg{width:17px;height:17px;stroke:#7d8981}.search-console input{color:#26332d;font-size:12px}.search-console input::placeholder{color:#929b94}
.command-action{width:40px;height:40px;border:1px solid #e2e2da;border-radius:10px;background:#fffefa;color:#647168;transition:background .18s,border-color .18s,color .18s}
.command-action:hover{border-color:#c68b68;background:#fbf5ee;color:#854c2c;transform:none}.command-action svg{width:17px;height:17px}
.palette-trigger{font-size:11px;font-weight:750;letter-spacing:0;border-radius:9px}
.compose-primary{height:42px;gap:9px;padding:0 17px;border:1px solid #b55e33;border-radius:10px;background:#bd693c;color:#fffaf4;font:800 11px "Manrope",sans-serif;letter-spacing:.015em;box-shadow:none}
.compose-primary .plus{font-size:18px}.compose-primary:hover{transform:translateY(-1px);background:#a95730;box-shadow:0 5px 14px rgba(95,53,31,.12);filter:none}
.console-grid{grid-template-columns:224px minmax(320px,var(--mail-list-width,400px)) 10px minmax(0,1fr);background:var(--void)}
.nav-rail{align-items:stretch;padding:20px 13px 15px;border-right:1px solid #30453a;background:#24372e;color:#edf1e9;z-index:2}
.rail-brand{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:2px 7px 18px;border-bottom:1px solid rgba(233,239,229,.13)}
.rail-brand-title{color:#f1f3ec;font-size:13px;font-weight:800;letter-spacing:-.015em}
.rail-collapse{width:29px;height:29px;display:grid;place-items:center;border:1px solid rgba(235,241,230,.2);border-radius:8px;background:rgba(255,255,255,.04);color:#d6ded4;transition:background .2s,border-color .2s}
.rail-collapse:hover{border-color:rgba(255,255,255,.4);background:rgba(255,255,255,.1)}
.rail-collapse svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rail-label{margin:22px 8px 9px;color:#a9b7a9;font:800 9px/1.2 "Manrope",sans-serif;letter-spacing:.11em;writing-mode:horizontal-tb;transform:none}
.rail-channels{align-items:stretch;gap:5px}
.rail-channel{width:100%;height:auto;min-height:58px;flex-direction:row;justify-content:flex-start;gap:11px;padding:8px 10px;border:1px solid transparent;border-radius:10px;text-align:left;color:#d6dfd5}
.rail-channel:before{left:-13px;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0}
.channel-avatar{width:34px;height:34px;flex:none;display:grid;place-items:center;border:1px solid rgba(243,241,228,.18);border-radius:10px;background:rgba(255,255,255,.08);color:#f5eee2;font:800 12px "Manrope",sans-serif}
.rail-channel .channel-name{display:block;min-width:0;flex:1;color:inherit;font:750 12px "Manrope",sans-serif;letter-spacing:0}
.rail-channel small{display:block;position:absolute;left:56px;bottom:8px;color:#a7b5a7;font:9px "Manrope",sans-serif;letter-spacing:0}
.rail-channel.active{border-color:rgba(244,184,139,.18);background:#344b3f;color:#fff8ef}.rail-channel.active:before{background:#df9468;box-shadow:none}
.rail-channel.active .channel-avatar{border-color:#b98a68;background:#465c4f;color:#fff}
.rail-channel:hover{border-color:rgba(243,241,228,.13);background:rgba(255,255,255,.07);color:#fff}
.rail-divider{width:auto;height:1px;margin:15px 7px 4px;background:rgba(233,239,229,.14)}
.rail-folder{width:100%;height:40px;display:flex;align-items:center;justify-content:flex-start;gap:12px;margin:2px 0;padding:0 11px;border:1px solid transparent;border-radius:9px;background:transparent;color:#cfdbcf;text-align:left}
.rail-folder svg{width:17px;height:17px;flex:none;stroke:currentColor;stroke-width:1.65}
.rail-folder .folder-name{display:block;flex:1;color:inherit;font:650 12px "Manrope",sans-serif}
.rail-folder.active{border-color:rgba(244,184,139,.13);background:#364d41;color:#fff7ef}
.rail-folder.active:before{content:"";width:3px;height:18px;margin-left:-11px;margin-right:8px;border-radius:0 3px 3px 0;background:#df9468}
.rail-folder:hover{background:rgba(255,255,255,.08);color:#fff}
.folder-count,.channel-count{margin-left:auto;color:#e9b18a;font:750 10px "Manrope",sans-serif}
.custom-labels{display:flex;flex-direction:column;gap:3px;padding:0 2px}.labels-none{padding:7px 8px;color:#a9b7a9;font:10px "Manrope",sans-serif}
.label-color-dot{width:7px;height:7px;flex:none;border-radius:50%;background:var(--label-color)}
.manage-labels-button{align-self:flex-start;margin:8px 4px 0;padding:7px 8px;border:0;border-radius:7px;background:transparent;color:#c9d5c8;font:650 10px "Manrope",sans-serif}
.manage-labels-button:hover{background:rgba(255,255,255,.08);color:white}
.rail-bottom{flex-direction:row;justify-content:flex-start;gap:9px;margin-top:auto;padding:13px 8px 2px;border-top:1px solid rgba(233,239,229,.14);color:#b7c4b7;font:650 9px "Manrope",sans-serif;letter-spacing:.01em}
.rail-bottom strong{display:none}.rail-access{width:7px;height:7px;border:0;border-radius:50%;transform:none;background:#8cbb97;box-shadow:0 0 0 3px rgba(140,187,151,.12)}
.message-workspace{background:#fffefa;border-right:1px solid #e4e3da}
.workspace-heading{padding:26px 22px 20px;border-bottom:1px solid #e8e7df;background:#fffefa}.workspace-heading:before{display:none}
.eyebrow,.workspace-code{color:#8b948d;font:750 9px/1.3 "Manrope",sans-serif;letter-spacing:.09em}
.workspace-title-row{align-items:flex-end;margin-top:13px}
.workspace-heading h1{color:#1d2a24;font-size:29px;font-weight:850;letter-spacing:-.055em;text-transform:none}
.workspace-subtitle{margin-top:7px;color:#78847c;font:550 11px "Manrope",sans-serif}
.workspace-stat span{color:#929a93;font:750 8px "Manrope",sans-serif;letter-spacing:.08em}.workspace-stat strong{color:#26352d;font:800 18px "Manrope",sans-serif}
.mailbox-selector,.folder-strip{display:none}
.list-caption{height:48px;padding:0 19px;color:#859087;font:750 9px "Manrope",sans-serif;letter-spacing:.08em;border-bottom:1px solid #eeede7;background:#fffefa}
.list-caption-left{display:flex;align-items:center;gap:8px}.list-caption-left i{width:6px;height:6px;border-radius:50%;background:#c27b51}.list-caption span:last-child{color:#738077}
.filter-switch{padding-left:10px;border-left:1px solid #e7e6df}
.filter-tab{height:28px;padding:0 8px;border-radius:6px;color:#8a948d;font:750 9px "Manrope",sans-serif;letter-spacing:.03em}.filter-tab.active{background:#f2eee7;color:#8c542f}
.thread-list{padding:7px 8px 20px;background:#fffefa;scrollbar-color:#d4d8cf transparent}
.thread-list::-webkit-scrollbar-thumb,.message-scroll::-webkit-scrollbar-thumb{border-radius:5px;background:#d1d8ce}
.thread{min-height:92px;grid-template-columns:40px minmax(0,1fr);gap:12px;padding:15px 13px 14px;border:1px solid transparent;border-bottom:1px solid #ecece5;border-radius:9px;background:transparent;transition:background .18s,border-color .18s,transform .18s}
.thread:after{display:none}.thread:hover{border-color:#e9e6dd;background:#faf9f5}.thread.selected{border-color:#e5c7b0;background:#fbf3eb;box-shadow:inset 3px 0 #bd693c}
.thread-index{width:38px;height:38px;display:grid;place-items:center;align-self:start;margin-top:1px;border:1px solid #ebdfd3;border-radius:12px;background:#f6eee5;color:#895332;font:800 13px "Manrope",sans-serif;letter-spacing:-.02em;padding:0}
.thread.unread .thread-index{border-color:#e6c5a9;background:#faeee4;color:#874c2b}.thread-signal,.thread-open{display:none}
.thread-main{min-width:0;gap:5px;animation:none}.thread-top{align-items:center;margin-bottom:0}
.thread-sender{color:#39463e;font-size:12px;font-weight:750}.thread.unread .thread-sender{color:#1e2c24;font-weight:850}
.thread-date{color:#89928a;font:600 10px "Manrope",sans-serif}
.thread-subject{color:#202c26;font-size:13px;line-height:1.35;font-weight:800;letter-spacing:-.018em}
.thread-preview{color:#77837b;font:500 11px/1.45 "Manrope",sans-serif}.thread-preview:empty{display:none}
.thread-bottom{min-height:14px;gap:6px;margin-top:2px}.thread-unread,.thread-read{font:750 9px "Manrope",sans-serif;letter-spacing:0;text-transform:none}
.thread-unread{padding:3px 7px;border-radius:999px;background:#f7e8dc;color:#a5572e}.thread-read{display:none}
.thread-tag{padding:3px 7px;border:1px solid #e7e5dd;border-radius:999px;background:#f7f6f1;color:#65736a;font:650 9px "Manrope",sans-serif;letter-spacing:0}
.thread-tag.draft-tag{border-color:#e9cbb4;background:#fbf1e7;color:#99572e}
.custom-label-tag{border-color:color-mix(in srgb,var(--label-color) 32%,#fff);background:color-mix(in srgb,var(--label-color) 10%,#fff);color:#5d625b}
.stream-empty{margin:20px 12px;padding:30px 22px;border:1px solid #e8e7df;border-radius:12px;background:#faf9f5;color:#68756d}
.stream-empty-title{color:#26342c;font:800 14px "Manrope",sans-serif;letter-spacing:-.02em}.stream-empty p{color:#78847b;font:500 12px/1.6 "Manrope",sans-serif}
.list-loading,.reader-loading{min-height:150px;color:#7c887f;font:600 11px "Manrope",sans-serif;letter-spacing:0}
.list-loading i,.reader-loading i{width:6px;height:6px;background:#bd693c;box-shadow:none}
.list-more{padding:12px}.list-more button{width:100%;min-height:38px;border:1px solid #e5e4dc;border-radius:9px;background:#faf9f5;color:#58675e;font:700 11px "Manrope",sans-serif}
.list-more button:hover{border-color:#d6a681;background:#fbf4ec;color:#8c542f}
.mail-splitter{display:block;width:10px;cursor:col-resize;background:#f2f1eb;position:relative;z-index:3;touch-action:none}
.mail-splitter:before{content:"";position:absolute;top:0;bottom:0;left:4px;width:1px;background:#e2e2d9}
.mail-splitter span{position:absolute;left:2px;top:calc(50% - 22px);width:5px;height:44px;border-radius:5px;background:#d2d6cd;opacity:0;transition:opacity .18s}
.mail-splitter:hover span,.mail-splitter:focus-visible span{opacity:1}body.mail-resizing{cursor:col-resize;user-select:none}
.reader{background:#f7f6f1;color:#202c26;overflow:auto}.reader:before,.reader:after{display:none}
.reader-empty{padding:28px;animation:none}.reader-hud,.reader-wordmark,.reader-tagline,.reader-footer{display:none}
.empty-content{max-width:440px;margin:0 auto;text-align:center}
.reader-empty-icon{width:58px;height:58px;display:grid;place-items:center;margin:0 auto 26px;border:1px solid #e4e2d8;border-radius:17px;background:#fffefa;color:#a9653e;box-shadow:0 4px 14px rgba(45,53,43,.035)}
.reader-empty-icon svg{width:29px;height:25px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
.empty-content .eyebrow{color:#a36c4b}.empty-content h2{margin:12px 0 9px;color:#24322b;font:italic 38px/1.08 "Instrument Serif",Georgia,serif;letter-spacing:-.025em}
.empty-content p{max-width:370px;margin:0 auto;color:#738077;font:500 13px/1.7 "Manrope",sans-serif}
.empty-shortcuts{justify-content:center;gap:13px;margin-top:22px}.empty-shortcuts span{color:#818b83;font:600 10px "Manrope",sans-serif}
.empty-shortcuts kbd{min-width:22px;height:22px;border:1px solid #e1e1d8;border-radius:6px;background:#fffefa;color:#536159;font:700 10px "IBM Plex Mono",monospace;box-shadow:0 1px 0 #e1e1d8}
.reader-head{padding:22px clamp(20px,3vw,38px) 22px;border-bottom:1px solid #e4e3da;background:#fffefa;color:#202c26}
.reader-toolbar{gap:8px;margin-bottom:18px}
.reader-back{height:33px;padding:0 11px;border:1px solid #e3e3db;border-radius:8px;background:#fffefa;color:#59675e;font:700 10px "Manrope",sans-serif;letter-spacing:0}
.reader-back span{color:#bd693c}.reader-back:hover{border-color:#d5a27e;background:#fbf5ef;color:#88512f}
.reader-path{color:#8a948c;font:700 9px "Manrope",sans-serif;letter-spacing:.02em}.reader-path i{background:#79a486;box-shadow:0 0 0 3px rgba(121,164,134,.12)}
.reader-tools{gap:6px}.reader-action{width:34px;height:33px;border:1px solid #e3e3db;border-radius:8px;background:#fffefa;color:#66736a;font-size:13px}
.reader-action:hover{border-color:#d5a27e;background:#fbf5ef;color:#88512f;transform:none}
.reader-title-wrap{max-width:980px}.reader-kicker{color:#8a948c;font:750 9px "Manrope",sans-serif;letter-spacing:.08em}
.reader-subject{margin:10px 0 10px;color:#1f2b25;font-size:clamp(24px,2.3vw,34px);font-weight:850;line-height:1.13;letter-spacing:-.05em}
.reader-from{color:#68756d;font:550 12px/1.55 "Manrope",sans-serif}.reader-from span{padding:0 5px;color:#bd693c}
.message-scroll{padding:26px clamp(18px,3vw,38px) 32px;background:#f7f6f1;scrollbar-color:#d1d8ce transparent}
.message{max-width:960px;margin:0 0 16px;padding:22px 25px 24px;border:1px solid #e7e7df;border-radius:14px;background:#fffefa;box-shadow:0 5px 18px rgba(35,49,39,.035);animation:threadArrive .24s both}
.message-index{display:none}.message-head{align-items:center;gap:13px;margin-bottom:0;padding-bottom:14px;border-bottom:1px solid #efeee8}
.avatar{width:42px;height:42px;border:1px solid #e7d6c6;border-radius:13px;background:#f6eee5;color:#8b5837;font-size:14px;font-weight:850}
.message-ident{gap:4px}.message-name{color:#25332b;font-size:14px;font-weight:800}
.message-address{color:#78837b;font:600 11px/1.45 "Manrope",sans-serif}.message-address span{color:#b0b9b1}.message-time{color:#929b94;font:550 10px "Manrope",sans-serif}
.message-body{padding:20px 0 2px 55px;color:#303d35;font:500 14px/1.8 "Manrope",sans-serif}.message-body pre{color:#303d35;font:500 14px/1.8 "Manrope",sans-serif}
.message-body iframe{display:block;width:100%;min-height:180px;border:0;background:#fff}.attachment-strip{margin:14px 0 0 55px}
.attachment-link{border:1px solid #e2e3dc;border-radius:8px;background:#faf9f5;color:#56645b;font:650 11px "Manrope",sans-serif}
.attachment-link:hover{border-color:#d6a681;background:#fbf4ec;color:#8c542f}
.reply-box{padding:15px clamp(18px,3vw,38px) calc(15px + env(safe-area-inset-bottom));border-top:1px solid #e4e3da;background:#fffefa}
.reply-inner{max-width:960px;margin:0;padding:15px 17px;border:1px solid #e5e5dd;border-radius:12px;background:#fffefa;box-shadow:0 2px 8px rgba(35,49,39,.025)}
.reply-topline{color:#8a948c;font:750 9px "Manrope",sans-serif;letter-spacing:.07em}
.reply-to{margin:9px 0 8px;color:#768279;font:550 11px "Manrope",sans-serif}.reply-to strong{color:#2b3931;font-weight:750}
.reply-inner textarea{width:100%;min-height:74px;padding:12px 13px;border:1px solid #e4e5dd;border-radius:9px;background:#fbfaf6;color:#2b3931;font:13px/1.65 "Manrope",sans-serif}
.reply-inner textarea:focus{border-color:#c68b68;outline:0;box-shadow:0 0 0 3px rgba(189,105,60,.1)}
.reply-actions{gap:12px;margin-top:10px}.reply-all-toggle{color:#65736a;font:700 10px "Manrope",sans-serif}.reply-all-toggle input{accent-color:#bd693c}
.reply-actions .hint{color:#929b94;font:10px "Manrope",sans-serif}
.send-btn{min-height:37px;padding:0 16px;border:1px solid #b55e33;border-radius:9px;background:#bd693c;color:#fffaf4;font:800 10px "Manrope",sans-serif;letter-spacing:.01em}
.send-btn:hover{background:#a95730;box-shadow:0 3px 9px rgba(95,53,31,.12)}
.modal-backdrop{background:rgba(23,32,27,.45);backdrop-filter:blur(8px)}
.modal{width:min(100%,640px);border:1px solid #e1e1d8;border-radius:16px;background:#fffefa;color:#26332d;box-shadow:0 24px 70px rgba(31,42,35,.18)}
.modal-head{padding:18px 22px;border-bottom:1px solid #e9e8e1}.modal-head strong{color:#25322b;font:800 16px "Manrope",sans-serif;letter-spacing:-.02em}
.modal-head .eyebrow{font-size:9px;color:#969d95}.modal-head .command-action{width:32px;height:32px}
.compose{gap:13px;padding:22px}.compose-label{gap:7px;color:#718078;font:750 10px "Manrope",sans-serif;letter-spacing:.02em}
.compose input:not([type=file]),.compose textarea{min-height:42px;padding:11px 13px;border:1px solid #e0e2d9;border-radius:8px;background:#fbfaf6;color:#26332d;font:13px "Manrope",sans-serif}
.compose textarea{min-height:180px;line-height:1.65}.compose input::placeholder,.compose textarea::placeholder{color:#9aa39b}
.compose input:focus,.compose textarea:focus{border-color:#c68b68;outline:0;box-shadow:0 0 0 3px rgba(189,105,60,.1)}
.compose-foot{align-items:center}.compose-foot .hint{color:#929b94;font:10px "Manrope",sans-serif}
.compose-secondary{min-height:36px;border:1px solid #e0e2d9;border-radius:8px;background:#f8f7f2;color:#5c6a61;font:700 10px "Manrope",sans-serif;letter-spacing:0}
.compose-secondary:hover{border-color:#d6a681;background:#fbf4ec;color:#8c542f}
.toast{border:1px solid #e1e1d8;border-radius:10px;background:#25372e;color:#fffaf2;box-shadow:0 10px 28px rgba(31,42,35,.18);font:600 12px "Manrope",sans-serif}
.notification-modal{max-width:560px}.notification-content{padding:21px}
.notification-intro{border:1px solid #ebe5da;border-radius:10px;background:#faf8f2}
.notification-orbit{border:1px solid #e9d3bf;border-radius:10px;color:#a55f39;box-shadow:none}
.notification-intro strong{color:#2b3931;font:800 13px "Manrope",sans-serif}.notification-intro p{color:#758178;font:11px/1.55 "Manrope",sans-serif}
.notification-master{border-bottom:1px solid #ecebe4}
.notification-master strong,.notification-channel-copy strong{color:#39473e;font:800 11px "Manrope",sans-serif;letter-spacing:.01em}
.notification-master small,.notification-channel-copy small{color:#859087;font:11px/1.45 "Manrope",sans-serif}
.notification-channel-row{border-bottom:1px solid #ecebe4}.notification-channel-index{color:#a4613d;font:750 9px "Manrope",sans-serif;letter-spacing:.04em}
.notification-channel-index.support-index{color:#668d9c}
.notification-status{border:1px solid #e8e7df;border-radius:8px;background:#f7f6f1;color:#6b786f;font:750 9px "Manrope",sans-serif;letter-spacing:.03em}
.notification-footnote{color:#8c968e;font:10px/1.55 "Manrope",sans-serif}
.labels-modal,.command-modal{background:#fffefa;color:#26332d}.labels-content{padding:21px}
.labels-modal-intro{border:1px solid #ebe5da;border-radius:10px;background:#faf8f2}
.labels-modal-intro strong{color:#2b3931}.labels-modal-intro p{color:#758178}
.labels-modal-icon{border:1px solid #e9d3bf;border-radius:9px;background:#fbf3eb;color:#a55f39}
.labels-section-heading{color:#879188;font:750 9px "Manrope",sans-serif;letter-spacing:.05em}
.label-choice{border:1px solid #e8e7df;border-radius:8px;background:#fbfaf6;color:#354239}
.labels-create-form label{color:#7a867d;font:750 9px "Manrope",sans-serif}
.labels-create-form input:not([type=color]){border:1px solid #e0e2d9;border-radius:8px;background:#fbfaf6;color:#26332d}
.labels-create-form button,.labels-save{border:1px solid #b55e33;border-radius:8px;background:#bd693c;color:#fffaf4;font:800 10px "Manrope",sans-serif}
.labels-modal-note{color:#89948c;font:10px/1.55 "Manrope",sans-serif}
.command-search-row{border-bottom:1px solid #ecebe4}.command-search-row input{color:#26332d}
.command-search-row kbd,.command-search-row button{border:1px solid #e4e3da;border-radius:6px;background:#f8f7f2;color:#65736a}
.command-palette-heading,.command-palette-footer{color:#89948c}.command-result{border-radius:8px}
.command-result:hover,.command-result.active{background:#f7f3ec}
@media(min-width:1161px){
 .console-grid.nav-collapsed{grid-template-columns:68px minmax(320px,var(--mail-list-width,400px)) 10px minmax(0,1fr)}
 .console-grid.nav-collapsed .nav-rail{align-items:center;padding:18px 7px 14px}
 .console-grid.nav-collapsed .rail-brand{justify-content:center;padding:0 0 15px;border-bottom:0}
 .console-grid.nav-collapsed .rail-brand-title,.console-grid.nav-collapsed .rail-label,.console-grid.nav-collapsed .rail-channel .channel-name,.console-grid.nav-collapsed .rail-channel small,.console-grid.nav-collapsed .rail-divider,.console-grid.nav-collapsed .rail-folder .folder-name,.console-grid.nav-collapsed .custom-labels,.console-grid.nav-collapsed .manage-labels-button,.console-grid.nav-collapsed .rail-bottom>span{display:none}
 .console-grid.nav-collapsed .rail-collapse svg{transform:rotate(180deg)}
 .console-grid.nav-collapsed .rail-channel{width:46px;min-height:48px;justify-content:center;padding:6px}
 .console-grid.nav-collapsed .channel-avatar{width:32px;height:32px}
 .console-grid.nav-collapsed .rail-folder{width:44px;height:42px;justify-content:center;padding:0}
 .console-grid.nav-collapsed .rail-folder.active:before{display:none}
 .console-grid.nav-collapsed .rail-bottom{justify-content:center;padding-top:13px}
}
@media(max-width:1160px) and (min-width:841px){
 .rail-collapse{display:none}
 .console-grid{grid-template-columns:68px minmax(300px,var(--mail-list-width,370px)) 10px minmax(0,1fr)}
 .nav-rail{align-items:center;padding:16px 7px 14px}
 .rail-brand{justify-content:center;padding:0 0 14px;border-bottom:0}
 .rail-brand-title,.rail-label,.rail-channel .channel-name,.rail-channel small,.rail-divider,.rail-folder .folder-name,.custom-labels,.manage-labels-button,.rail-bottom>span{display:none}
 .rail-channel{width:46px;min-height:48px;justify-content:center;padding:6px}.channel-avatar{width:32px;height:32px}
 .rail-folder{width:44px;height:42px;justify-content:center;padding:0}.rail-bottom{justify-content:center}
 .workspace-heading{padding:22px 18px 17px}.thread{padding-left:11px;padding-right:11px}
}
@media(max-width:840px) and (min-width:641px){
 .rail-collapse{display:none}
 .console-grid{grid-template-columns:62px minmax(270px,var(--mail-list-width,330px)) 8px minmax(220px,1fr)}
 .nav-rail{padding:13px 5px}.rail-brand{justify-content:center;padding:0 0 12px;border:0}
 .rail-brand-title,.rail-label,.rail-channel .channel-name,.rail-channel small,.rail-divider,.rail-folder .folder-name,.custom-labels,.manage-labels-button,.rail-bottom>span{display:none}
 .rail-channel{width:43px;min-height:45px;justify-content:center;padding:5px}.channel-avatar{width:29px;height:29px}
 .rail-folder{width:41px;height:39px;justify-content:center;padding:0}
 .workspace-heading{padding:20px 15px 14px}.workspace-heading h1{font-size:25px}
 .list-caption{padding:0 12px}.list-order{display:none}
 .thread{min-height:84px;grid-template-columns:34px minmax(0,1fr);gap:9px;padding:12px 9px}.thread-index{width:33px;height:33px}
 .thread-sender{font-size:11px}.thread-subject{font-size:12px}.thread-preview{font-size:10px}
 .reader-head{padding:16px}.reader-subject{font-size:22px}.message-scroll{padding:15px}.message{padding:17px}
 .message-body{padding-left:0;font-size:13px}.reply-box{padding:12px}
}
@media(max-width:640px){
 .app{min-height:0}.command-bar{height:62px;flex-basis:62px;padding:0 10px;grid-template-columns:minmax(0,1fr) auto;gap:7px}
 .brand-lockup{gap:7px}.brand-emblem{width:36px;height:36px;flex-basis:36px}.brand-emblem .sonalit-sigil{width:35px;height:35px}
 .brand-name{font-size:12px;letter-spacing:.1em}.brand-meta{font-size:7px;letter-spacing:.025em}
 .command-actions{gap:4px}.search-console{width:34px;height:35px;padding:0;justify-content:center;border:0;background:transparent}
 .search-console:focus-within{width:min(40vw,170px);padding:0 8px;border:1px solid #d6a681;background:#fffefa}.search-console svg{width:17px;height:17px}
 .command-action{width:33px;height:34px}.palette-trigger{display:none}
 .compose-primary{width:36px;height:35px;justify-content:center;padding:0}.compose-primary .compose-label{display:none}
 .console-grid{display:block;position:relative;overflow:hidden}.nav-rail{display:none}.mail-splitter{display:none}
 .message-workspace{position:absolute;inset:0;width:100%;height:100%;border:0}
 .workspace-heading{padding:14px 14px 11px}.workspace-heading h1{font-size:24px}
 .workspace-subtitle{font-size:10px;margin-top:5px}.workspace-stat span{font-size:7px}.workspace-stat strong{font-size:15px}
 .mailbox-selector{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #e9e8e1}
 .mailbox-select{min-height:57px;padding:8px 10px;gap:7px;border-right:1px solid #e9e8e1;background:#fffefa}.mailbox-select.active{background:#fbf3eb}
 .mailbox-code{width:27px;height:27px;border-color:#eadfd4;border-radius:8px;color:#8d603e;font-size:9px}
 .mailbox-text strong{color:#3b493f;font-size:9px;letter-spacing:.05em}.mailbox-text small{color:#89938b;font-size:8px}
 .folder-strip{display:flex;align-items:center;gap:3px;padding:7px 8px;border-bottom:1px solid #e8e7df;background:#fffefa}
 .folder-tab{height:30px;padding:0 8px;border-radius:7px;font:750 9px "Manrope",sans-serif;letter-spacing:0;color:#78837b}
 .folder-tab svg{width:13px;height:13px}.folder-tab.active{border-color:#ecd5c2;background:#fbf1e7;color:#945a35}
 .filter-switch{margin-left:auto;padding:1px 0 1px 5px}.filter-tab{height:25px;padding:0 6px;font-size:8px}
 .list-caption{height:39px;padding:0 12px}.list-caption-left{font-size:9px}
 .thread{min-height:82px;padding:11px 10px;grid-template-columns:34px minmax(0,1fr);gap:9px;border-radius:7px}
 .thread-index{width:33px;height:33px;border-radius:10px;font-size:11px}.thread-sender{font-size:11px}.thread-date{font-size:9px}
 .thread-subject{font-size:12px}.thread-preview{font-size:10px;line-height:1.4}.thread-tag,.thread-unread{font-size:8px}
 .reader{display:none;position:absolute;inset:0;width:100%;height:100%;z-index:8;overflow:hidden}
 .console-grid.show-reader .message-workspace{display:none}.console-grid.show-reader .reader{display:flex}
 .reader-empty{padding:16px}.empty-content{margin:0 auto}.reader-empty-icon{width:49px;height:49px;margin-bottom:19px;border-radius:14px}
 .empty-content h2{font-size:32px}.empty-content p{font-size:12px}.empty-shortcuts{gap:8px;margin-top:17px}
 .reader-head{padding:13px 13px 14px}.reader-toolbar{gap:5px;margin-bottom:13px;flex-wrap:wrap}
 .reader-path{display:none}.reader-back{height:29px;font-size:9px}.reader-tools{gap:4px}
 .reader-action{height:29px;width:30px}.reader-subject{margin:7px 0;font-size:20px}.reader-from{font-size:10px}
 .message-scroll{padding:11px 9px}.message{padding:14px 13px;border-radius:11px}
 .message-head{gap:9px;flex-wrap:wrap}.avatar{width:33px;height:33px}
 .message-name{font-size:12px}.message-address{font-size:9px}.message-time{font-size:9px}
 .message-body{padding:14px 0 2px;font-size:13px;line-height:1.65}.message-body pre{font-size:13px;line-height:1.65}
 .attachment-strip{margin:12px 0 0}.reply-box{padding:9px 9px calc(9px + env(safe-area-inset-bottom))}
 .reply-inner{padding:11px;border-radius:10px}.reply-topline{font-size:8px}.reply-inner textarea{min-height:64px;font-size:12px}
 .reply-actions{gap:8px;flex-wrap:wrap}.reply-actions .hint{display:none}.send-btn{min-height:35px;font-size:9px}
 .modal-backdrop{padding:9px}.modal{width:100%;max-height:calc(100dvh - 18px);overflow:auto}
 .compose{padding:14px;gap:10px}.compose textarea{min-height:125px}.compose-foot{gap:9px}
 .compose-controls{width:100%;justify-content:stretch}.compose-controls button{flex:1}
 .notification-content,.labels-content{padding:15px}.notification-channel-row{grid-template-columns:minmax(0,1fr) auto;gap:8px}.tone-test{grid-column:1/-1;justify-self:start}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}}

@media(max-width:640px){
 .folder-disclosure{border:1px solid #e3e3db;border-radius:10px;background:#faf9f5;color:#344139}
 .folder-disclosure[aria-expanded="true"]{border-color:#dfc1a9;background:#fffefa;box-shadow:0 3px 10px rgba(42,52,44,.045)}
 .folder-disclosure-icon{stroke:#a86742}
 .folder-disclosure-copy strong{color:#536258;font:750 10px "Manrope",sans-serif;letter-spacing:.03em}
 .folder-disclosure-copy small{color:#89948b;font:10px "Manrope",sans-serif}
 .folder-current{max-width:110px;padding:6px 9px;border:1px solid #ead8c8;border-radius:8px;background:#fbf0e7;color:#8c542f;font:750 10px "Manrope",sans-serif}
 .folder-disclosure-chevron{stroke:#718078}
 .folder-options>.folder-tab{border:1px solid #e6e5dd;border-radius:9px;background:#fffefa;color:#67746b;font:700 10px "Manrope",sans-serif}
 .folder-options>.folder-tab.active{border-color:#e8c8ae;background:#fbf1e8;color:#935831}
 .folder-options>.folder-tab[data-folder="sent"].active{border-color:#d6e1dd;background:#f0f5f2;color:#4e7463}
 .folder-options>.mobile-manage-labels{border:1px dashed #d8d9d0;border-radius:9px;background:#faf9f5;color:#8b5b3b;font:700 9px "Manrope",sans-serif}
 .mobile-label{border:1px solid #e7e5dd;border-radius:8px;background:#fbfaf6;color:#526057;font:650 10px "Manrope",sans-serif}
 .labels-none-mobile{color:#89948b;font:10px "Manrope",sans-serif}
}

/* Final harmonisation for the command palette and reader divider */
.command-search-row{background:#fffefa}
.command-search-row input{border:0;background:transparent;color:#26332d}
.command-search-row kbd,.command-search-row button{border:1px solid #e4e3da;border-radius:7px;background:#f8f7f2;color:#65736a}
.command-search-row kbd{font:700 10px "IBM Plex Mono",monospace}
.command-palette-heading{padding:13px 17px;border-bottom:1px solid #ecebe4;background:#fffefa;color:#65736a;font:750 9px "Manrope",sans-serif;letter-spacing:.06em}
.command-palette-heading small{color:#929b94;font:650 9px "Manrope",sans-serif;letter-spacing:0}
.command-results{background:#fffefa}
.command-result{border:1px solid transparent;color:#334139}
.command-result:hover,.command-result.active{border-color:#e7e4db;background:#f7f4ed}
.command-result .command-result-title{color:#29372f}
.command-palette-footer{padding:11px 17px;border-top:1px solid #ecebe4;background:#f8f7f2;color:#89948c;font:650 9px "Manrope",sans-serif;letter-spacing:0}
.notification-orbit svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
.mail-splitter{width:10px;min-width:10px;max-width:10px}
@media(max-width:840px) and (min-width:641px){.mail-splitter{width:8px;min-width:8px;max-width:8px}}

/* Persistent message state controls */
.thread-state-tag{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border:1px solid #e8e1d7;border-radius:5px;background:#fbf8f2;font:750 10px "Manrope",sans-serif;line-height:1}
.state-star{color:#a66b2c;border-color:#ead8be;background:#fbf3e7}
.state-flag{color:#a65b3c;border-color:#ead0c0;background:#fbf0e9}
.state-pin{color:#61786b;border-color:#d8e1d8;background:#f0f5ef}
.state-snooze{color:#737d92;border-color:#dbe0e8;background:#f3f5f8}
.metadata-action[aria-pressed="true"]{border-color:#e1c29f;background:#fbf1e7;color:#955a34}
.metadata-glyph{font:800 15px "Manrope",sans-serif}
.snooze-menu summary{display:flex;align-items:center;gap:6px}
.snooze-menu-items{min-width:178px}
.snooze-menu-items button{width:100%;padding:9px 12px;border:0;border-radius:6px;background:transparent;color:#44534a;text-align:left;font:650 11px "Manrope",sans-serif}
.snooze-menu-items button:hover{background:#f7f1e8;color:#8c542f}
.snooze-menu-items button[hidden]{display:none}
@media(max-width:640px){.metadata-action{padding:0 7px}.metadata-action span:last-child{display:none}.thread-state-tag{height:15px;min-width:15px;font-size:9px}}

/* Private conversation notes — visually separate from outbound email */
.internal-notes{margin:10px 0 8px;padding:17px 19px;border:1px solid #dedfd7;border-left:3px solid #718a77;border-radius:11px;background:#f4f6f1}
.internal-notes-head{display:flex;align-items:flex-start;justify-content:space-between;gap:15px}
.internal-notes-head>div{display:flex;flex-direction:column;gap:4px}
.internal-notes-head .eyebrow{color:#788b7d}
.internal-notes-head strong{color:#2b3930;font:800 14px "Manrope",sans-serif}
.internal-notes-head small{color:#78847b;font:500 10px/1.5 "Manrope",sans-serif}
.internal-only{padding:5px 8px;border:1px solid #d9e1d7;border-radius:6px;background:#eaf0e8;color:#52705a;font:750 8px "Manrope",sans-serif;letter-spacing:.06em}
.internal-note-list{display:flex;flex-direction:column;gap:8px;margin:13px 0}
.internal-note{padding:11px 12px;border:1px solid #e1e5dd;border-radius:8px;background:#fffefa}
.internal-note-meta{display:flex;align-items:center;gap:9px}
.internal-note-meta strong{color:#44544a;font:750 10px "Manrope",sans-serif}
.internal-note-meta time{color:#8a958d;font:550 9px "Manrope",sans-serif}
.internal-note-meta button{margin-left:auto;padding:3px 6px;border:0;border-radius:5px;background:transparent;color:#9a6c59;font:650 9px "Manrope",sans-serif}
.internal-note-meta button:hover{background:#f8ece5;color:#9c543b}
.internal-note p{margin:7px 0 0;color:#344239;font:500 12px/1.6 "Manrope",sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}
.internal-notes-empty,.internal-notes-loading,.internal-notes-error{margin:0;padding:9px 0;color:#879289;font:500 10px/1.5 "Manrope",sans-serif}
.internal-notes-error{color:#a6533e}
.internal-note-form{display:flex;flex-direction:column;gap:7px;padding-top:11px;border-top:1px solid #e0e4dc}
.internal-note-form label{color:#5e7064;font:750 10px "Manrope",sans-serif}
.internal-note-form textarea{width:100%;min-height:54px;resize:vertical;padding:10px 11px;border:1px solid #dfe4dc;border-radius:8px;background:#fffefa;color:#2c3930;font:12px/1.6 "Manrope",sans-serif}
.internal-note-form textarea:focus{outline:0;border-color:#9fb19f;box-shadow:0 0 0 3px rgba(107,138,112,.1)}
.internal-note-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}
.internal-note-actions>span{color:#929a92;font:9px "Manrope",sans-serif}
.internal-note-submit{min-height:32px;padding:0 12px;border:1px solid #536f5c;border-radius:7px;background:#536f5c;color:#fff;font:750 10px "Manrope",sans-serif}
.internal-note-submit:hover{background:#415b49}
.internal-note-submit:disabled{opacity:.55;cursor:wait}
@media(max-width:640px){.internal-notes{margin:8px 0;padding:13px;border-radius:9px}.internal-note-form textarea{min-height:60px}.internal-note p{font-size:11px}}

.search-help-panel{position:absolute;z-index:30;right:clamp(170px,22vw,340px);top:calc(100% + 8px);width:min(390px,calc(100vw - 32px));padding:17px 18px;border:1px solid #394a43;background:#18221d;color:#f1eee6;box-shadow:0 18px 55px rgba(0,0,0,.42);font-size:11px;line-height:1.55}
.search-help-panel[hidden],.bulk-toolbar[hidden]{display:none!important}.search-help-panel strong{display:block;margin-bottom:10px;color:#ffd2a6;font-size:12px}.search-help-panel p{margin:6px 0;color:#d9e0d8}.search-help-panel code{color:#f2b47f;font:10px "IBM Plex Mono",monospace}.search-help-panel small{display:block;margin-top:12px;padding-top:10px;border-top:1px solid #394a43;color:#a8b4aa;font-size:9px}
.bulk-toolbar{display:flex;align-items:center;gap:12px;min-height:48px;padding:7px 14px;border-bottom:1px solid #29372f;background:#17211b;color:#dfe8dd;font-size:10px}
.bulk-select-all{display:flex;align-items:center;gap:7px;white-space:nowrap;color:#d5ded4}.bulk-select-all input,.thread-select input{width:15px;height:15px;accent-color:#d27c48;cursor:pointer}
#selected-count{font:10px "IBM Plex Mono",monospace;color:#ffc08c;white-space:nowrap}.bulk-actions{display:flex;align-items:center;gap:5px;flex:1;flex-wrap:wrap}.bulk-actions button,.bulk-clear{min-height:29px;padding:0 9px;border:1px solid #47544a;background:#202c24;color:#e8ece5;font-size:9px;font-weight:750;letter-spacing:.02em}.bulk-actions button:hover,.bulk-clear:hover{border-color:#cc8753;color:#ffd3ac}.bulk-actions button:disabled{opacity:.48;cursor:wait}.bulk-clear{margin-left:auto;background:transparent}
.thread-row{display:flex;align-items:stretch;min-width:0;border-bottom:1px solid #202931}.thread-row .thread{flex:1;min-width:0;border-bottom:0}.thread-select{flex:0 0 34px;display:flex;align-items:center;justify-content:center;border-bottom:0;background:rgba(255,255,255,.012);cursor:pointer}.thread-select span{display:none}.thread-row:hover .thread-select,.thread-row.is-selected .thread-select{background:rgba(210,124,72,.09)}.thread-row.is-selected .thread-select input{filter:drop-shadow(0 0 4px rgba(210,124,72,.45))}
@media(max-width:780px){.search-help-panel{right:16px;top:calc(100% + 6px)}.bulk-toolbar{gap:8px;padding:8px 10px;flex-wrap:wrap}.bulk-actions{order:3;flex:1 0 100%;overflow-x:auto;flex-wrap:nowrap;padding-bottom:2px}.bulk-actions button{flex:none}.bulk-clear{margin-left:auto}.thread-select{flex-basis:30px}}
@media(max-width:460px){.search-help-panel{right:8px}.bulk-toolbar{font-size:9px}.bulk-actions button{padding:0 7px}.thread-select{flex-basis:27px}}
/* Thread reader redesign — compact command rail, message-first canvas and reply dock */
.visually-hidden{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.reader{display:flex;flex-direction:column;min-height:0;overflow:hidden;background:#f7f6f1}
.reader-head{position:relative;z-index:5;flex:none;padding:13px clamp(16px,2.4vw,30px) 14px;background:#fffefa;border-bottom:1px solid #e8e6de;color:#26332d}
.reader-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0;margin:0 0 10px}
.reader-back{width:38px;height:38px;min-height:38px;min-width:38px;display:inline-grid;place-items:center;padding:0;border:1px solid #e4e5dd;border-radius:10px;background:#fffefa;color:#6b786f}
.reader-back svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.reader-path{display:flex;align-items:center;gap:8px;margin-right:auto;color:#89938a;font:700 9px "Manrope",sans-serif;letter-spacing:.035em;white-space:nowrap}
.reader-path i{width:6px;height:6px;border-radius:50%;background:#7aa184;box-shadow:0 0 0 3px rgba(122,161,132,.12)}
.reader-tools{display:flex;align-items:center;flex:0 0 auto;flex-wrap:nowrap;gap:6px;margin:0}
.reader-tools .reader-action,.reader-more-trigger{position:relative;width:38px;min-width:38px;height:38px;min-height:38px;display:inline-flex;align-items:center;justify-content:center;flex:none;padding:0;border:1px solid #e4e5dd;border-radius:10px;background:#fffefa;color:#66746a;gap:0}
.reader-tools .reader-action svg,.reader-more-trigger svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.reader-tools .reader-action:hover,.reader-more[open]>.reader-more-trigger{border-color:#d7b496;background:#fbf4ec;color:#9a5c37}
.reader-tools .reader-action[aria-pressed="true"]{border-color:#e3c6a8;background:#fcf3e9;color:#a66539}
.reader-tools> .reader-action>span:last-child:not(.metadata-glyph){position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.reader-tools .reader-action .metadata-glyph{position:static;width:auto;height:auto;margin:0;overflow:visible;clip:auto;color:inherit;font:800 17px "Manrope",sans-serif}
.reader-more{position:relative;flex:none}
.reader-more>summary.reader-more-trigger{list-style:none;cursor:pointer}
.reader-tools .reader-more-trigger{width:38px;min-width:38px;height:38px;min-height:38px;padding:0;border-radius:10px}
.reader-more>summary.reader-more-trigger::-webkit-details-marker{display:none}
.reader-more-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:40;width:244px;max-width:calc(100vw - 28px);padding:7px;border:1px solid #e2e2d9;border-radius:13px;background:#fffefa;box-shadow:0 16px 42px rgba(30,42,34,.16)}
.reader-more-menu .reader-action{width:100%;min-width:0;height:40px;min-height:40px;justify-content:flex-start;gap:10px;padding:0 11px;border:0;border-radius:8px;background:transparent;color:#45554a;font:700 11px "Manrope",sans-serif}
.reader-more-menu .reader-action:hover{background:#f5f2ea;color:#925a35}
.reader-more-menu .reader-action svg{width:16px;height:16px;flex:none}
.reader-more-menu .reader-action .metadata-glyph{font-size:16px}
.reader-more-menu .snooze-menu-items{display:grid;gap:2px;margin:5px 0;padding:6px 0;border-top:1px solid #eeede6;border-bottom:1px solid #eeede6}
.reader-more-menu .snooze-menu-items button{width:100%;min-height:36px;padding:0 11px;border:0;border-radius:7px;background:transparent;color:#536257;text-align:left;font:650 10px "Manrope",sans-serif}
.reader-more-menu .snooze-menu-items button:hover{background:#f6f1e8;color:#925a35}
.reader-more-menu .snooze-menu-items button[hidden],.reader-more-menu .reader-action[hidden]{display:none!important}
.reader-title-wrap{min-width:0;max-width:100%}
.reader-kicker{color:#99a097;font:800 8px "Manrope",sans-serif;letter-spacing:.11em}
.reader-subject{margin:4px 0 5px;color:#1f2d25;font-size:clamp(21px,2vw,27px);font-weight:850;line-height:1.12;letter-spacing:-.045em;overflow-wrap:anywhere}
.reader-from{max-width:100%;color:#748077;font:550 10px/1.45 "Manrope",sans-serif;overflow-wrap:anywhere}
.reader-from span{padding:0 5px;color:#bd693c}
.message-scroll{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:18px clamp(16px,2.4vw,30px) 22px;background:#f5f5ef;scrollbar-color:#d4d9d0 transparent}
.message{width:100%;max-width:1040px;margin:0 auto 12px;padding:18px 19px 19px;border:1px solid #e6e7df;border-radius:13px;background:#fffefa;box-shadow:0 3px 12px rgba(36,49,39,.035);animation:threadArrive .2s both}
.message-head{display:grid;grid-template-columns:40px minmax(0,1fr) auto;grid-template-rows:auto auto;align-items:center;column-gap:11px;row-gap:7px;margin:0;padding:0 0 11px;border-bottom:1px solid #efeee8}
.avatar{width:38px;height:38px;grid-column:1;grid-row:1/3;border-radius:11px}
.message-ident{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:3px;min-width:0}
.message-name{color:#28352d;font-size:13px;font-weight:800}
.message-address{color:#78837b;font:550 10px/1.35 "Manrope",sans-serif;overflow-wrap:anywhere;word-break:break-word}
.message-time{grid-column:3;grid-row:1;align-self:start;color:#90998f;font:550 9px "Manrope",sans-serif;white-space:nowrap}
.message-recipient{grid-column:2/4;grid-row:2;display:flex;align-items:flex-start;gap:6px;min-width:0;padding-top:7px;border-top:1px solid #f2f0e9}
.message-recipient span{flex:none;color:#a0a69e;font:800 8px "Manrope",sans-serif;letter-spacing:.07em}
.message-recipient strong{min-width:0;color:#778279;font:600 10px/1.45 "Manrope",sans-serif;overflow-wrap:anywhere;word-break:break-word}
.message-body{min-width:0;padding:15px 0 2px;color:#303c34;font:500 14px/1.75 "Manrope",sans-serif;overflow-wrap:anywhere}
.message-body pre{color:#303c34;font:500 14px/1.75 "Manrope",sans-serif}
.message-body iframe{display:block;width:100%;max-width:100%;min-height:170px;border:0;background:#fff}
.attachment-strip{display:flex;flex-wrap:wrap;gap:8px;margin:13px 0 0}
.attachment-link{min-height:40px;padding:0 11px;border:1px solid #e4e5dd;border-radius:9px;background:#faf9f5;color:#5b6a60;font:650 10px "Manrope",sans-serif}
.internal-notes{max-width:1040px;margin:3px auto 13px;border-radius:12px}
.reply-box{position:relative;z-index:6;flex:none;padding:8px clamp(12px,2vw,24px) calc(8px + env(safe-area-inset-bottom));border-top:1px solid #e7e6de;background:#fffefa}
.reply-collapsed{width:100%;min-height:52px;display:flex;align-items:center;gap:11px;padding:6px 10px;border:1px solid #e4e5dd;border-radius:11px;background:#fbfaf6;color:#46554b;text-align:left}
.reply-collapsed:disabled{opacity:.55;cursor:not-allowed}
.reply-collapsed-mark{width:34px;height:34px;display:grid;place-items:center;flex:none;border:1px solid #eadbc9;border-radius:9px;background:#f8efe5;color:#a66b42;font-size:17px}
.reply-collapsed-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}
.reply-collapsed-copy strong{overflow:hidden;color:#35443a;font:750 10px "Manrope",sans-serif;text-overflow:ellipsis;white-space:nowrap}
.reply-collapsed-copy small{color:#89938a;font:550 9px "Manrope",sans-serif}
.reply-collapsed-action{display:inline-flex;align-items:center;gap:8px;min-height:34px;padding:0 11px;border-radius:8px;background:#bd693c;color:#fffaf4;font:800 10px "Manrope",sans-serif}
.reply-collapsed-action b{font-size:13px}
.reply-collapsed[hidden],.reply-inner[hidden]{display:none!important}
.reply-inner{position:relative;max-width:1040px;margin:0 auto;padding:11px 13px;border:1px solid #e2e4dc;border-radius:12px;background:#fffefa;box-shadow:0 3px 12px rgba(35,49,39,.035)}
.reply-topline{display:flex;align-items:center;gap:10px;padding-right:34px;color:#8a948c;font:800 8px "Manrope",sans-serif;letter-spacing:.08em}
.reply-topline>span:nth-child(2){margin-left:auto;color:#9a866e;letter-spacing:0}
.reply-collapse{position:absolute;top:8px;right:9px;width:28px;height:28px;border:1px solid #e7e7df;border-radius:7px;background:#fffefa;color:#758077;font-size:17px}
.reply-to{margin:7px 0;color:#859087;font:600 10px "Manrope",sans-serif}
.reply-to strong{color:#344238;font-weight:750}
.reply-inner textarea{display:block;width:100%;min-height:88px;max-height:30dvh;resize:vertical;margin:7px 0 8px;padding:10px 12px;border:1px solid #e4e5dd;border-radius:9px;background:#fbfaf6;color:#28362e;font:13px/1.65 "Manrope",sans-serif}
.reply-inner textarea:focus{border-color:#c68b68;outline:0;box-shadow:0 0 0 3px rgba(189,105,60,.09)}
.reply-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap;margin-top:5px}
.reply-all-toggle{display:inline-flex;align-items:center;gap:6px;color:#68776c;font:700 9px "Manrope",sans-serif;white-space:nowrap}
.reply-all-toggle input{width:15px;height:15px;accent-color:#bd693c}
.reply-actions .hint{display:none}
.send-btn{min-height:39px;padding:0 15px;border:1px solid #b55e33;border-radius:9px;background:#bd693c;color:#fffaf4;font:800 10px "Manrope",sans-serif;letter-spacing:0}
@media(max-width:640px){
 .reader-head{padding:9px 13px 11px}
 .reader-topbar{gap:8px;margin-bottom:8px}
 .reader-back{width:36px;min-width:36px;height:36px;min-height:36px;border-radius:9px}
 .reader-path{display:none}
 .reader-tools{gap:5px;margin-left:auto}
 .reader-tools .reader-action,.reader-tools .reader-more-trigger{width:36px;min-width:36px;height:36px;min-height:36px;padding:0;border-radius:9px}
 .reader-subject{margin:3px 0 4px;font-size:21px;line-height:1.13}
 .reader-from{font-size:9px;line-height:1.4}
 .message-scroll{padding:10px 10px 15px}
 .message{max-width:none;margin:0 0 9px;padding:14px 13px 15px;border-radius:11px}
 .message-head{grid-template-columns:34px minmax(0,1fr);grid-template-rows:auto auto;column-gap:9px;row-gap:7px}
 .avatar{width:34px;height:34px;grid-column:1;grid-row:1}
 .message-ident{grid-column:2;grid-row:1;gap:3px}
 .message-name{font-size:12px}
 .message-address{font-size:9px}
 .message-time{grid-column:2;grid-row:2;justify-self:start;align-self:center;margin:0;font-size:8px}
 .message-recipient{grid-column:1/-1;grid-row:3;padding-top:7px}
 .message-recipient strong{font-size:9px}
 .message-body{padding:12px 0 1px;font-size:13px;line-height:1.68}
 .message-body pre{font-size:13px;line-height:1.68}
 .message-body iframe{min-height:150px}
 .attachment-link{width:auto;max-width:100%;min-height:38px;font-size:9px}
 .attachment-strip{margin:10px 0 0}
 .internal-notes{margin:7px 0 10px;padding:12px}
 .reply-box{padding:7px 9px calc(7px + env(safe-area-inset-bottom))}
 .reply-collapsed{min-height:47px;padding:5px 7px;gap:8px;border-radius:10px}
 .reply-collapsed-mark{width:31px;height:31px}
 .reply-collapsed-copy strong{font-size:9px}
 .reply-collapsed-copy small{font-size:8px}
 .reply-collapsed-action{min-height:31px;padding:0 9px;font-size:9px}
 .reply-inner{padding:10px;border-radius:10px}
 .reply-topline{font-size:8px}
 .reply-inner textarea{min-height:94px;max-height:28dvh;font-size:13px}
 .reply-actions{gap:7px}
 .reply-all-toggle{font-size:8px}
 .send-btn{min-height:39px;padding:0 13px;font-size:9px}
 .reader-more-menu{right:0;top:calc(100% + 6px);width:min(244px,calc(100vw - 26px))}
}
@media(min-width:641px){
 .reply-box{padding-top:8px;padding-bottom:8px}
 .reply-collapsed{max-width:1040px;margin:0 auto}
 .reply-inner textarea{min-height:76px}
}
@media(prefers-reduced-motion:reduce){.message{animation:none}}
@media(max-width:640px){.reader{display:none}.console-grid.show-reader .reader{display:flex}.console-grid.show-reader .message-workspace{display:none}}

/* Sonalit Mail — Obsidian Steel / Midnight Blue / Polished Gold */
:root{
 color-scheme:dark;
 --void:#080d14;
 --black:#0b111a;
 --graphite:#101a27;
 --panel:#142131;
 --line:#304357;
 --silver:#e1eaf3;
 --muted:#92a4b6;
 --ember:#d8b873;
 --green:#8ac6a6;
 --paper:#111d2b;
 --paper-deep:#0d1723;
 --paper-line:#34495e;
 --ink:#e4ecf4;
 --steel:#8197ad;
 --midnight:#0a1420;
 --blue:#23405b;
}
html,body{background:var(--void)!important;color:var(--ink)!important;color-scheme:dark!important}
body{background:radial-gradient(ellipse at 52% -30%,rgba(58,91,122,.22),transparent 55%),linear-gradient(145deg,#080d14,#0b1420 55%,#080e17)!important}
.app{background:transparent!important}
button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #e1c47f!important;outline-offset:3px!important;box-shadow:0 0 0 4px rgba(216,184,115,.12)!important}
.command-bar{
 background:linear-gradient(180deg,#151e2a 0%,#0c1520 100%)!important;
 border-bottom:1px solid #405267!important;
 box-shadow:inset 0 1px 0 rgba(255,255,255,.055),0 7px 25px rgba(0,0,0,.24)!important;
}
.command-bar:after{
 left:26px!important;width:clamp(90px,18vw,210px)!important;height:2px!important;
 background:linear-gradient(90deg,#f2dfa8 0%,#c6a66a 35%,rgba(116,151,184,.45) 72%,transparent)!important;
 box-shadow:0 0 9px rgba(218,189,123,.32),0 0 22px rgba(126,163,196,.13)!important;
}
.brand-name{color:#e6edf4!important;text-shadow:0 1px 10px rgba(139,170,199,.12)}
.brand-name span{color:#d8ba78!important}
.brand-meta{color:#91a4b8!important}
.brand-emblem{filter:drop-shadow(0 3px 9px rgba(0,0,0,.55))}
.brand-emblem:before{display:block!important;border-color:rgba(220,190,126,.66)!important;border-left-color:rgba(220,190,126,.12)!important;border-bottom-color:rgba(220,190,126,.22)!important;box-shadow:0 0 12px rgba(218,184,115,.12)}
.brand-emblem .sonalit-sigil{mix-blend-mode:screen!important;filter:contrast(1.12) saturate(.88) drop-shadow(0 0 6px rgba(201,178,125,.15))!important}
.search-console{background:linear-gradient(135deg,#111c29,#0c1520)!important;border:1px solid #3b5065!important;border-radius:10px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.045)!important}
.search-console:focus-within{border-color:#d4b574!important;box-shadow:inset 0 0 0 1px rgba(216,184,115,.16),0 0 0 3px rgba(216,184,115,.09)!important}
.search-console svg{stroke:#a9bacb!important}
.search-console input{color:#e3edf6!important}.search-console input::placeholder{color:#7f91a4!important}
.command-action{border:1px solid #40546a!important;background:linear-gradient(145deg,#1b2938,#111c29)!important;color:#b6c7d7!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.055),0 2px 7px rgba(0,0,0,.2)!important}
.command-action:hover{border-color:#d5b878!important;color:#f0d99f!important;background:linear-gradient(145deg,#26384b,#152334)!important}
.compose-primary{border:1px solid #e4c983!important;background:linear-gradient(135deg,#f0dca4 0%,#c5a46a 48%,#9c7c4e 100%)!important;color:#17202a!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.56),0 4px 15px rgba(173,137,75,.22)!important}
.compose-primary:hover{background:linear-gradient(135deg,#f8e8b9,#d3b77e 48%,#b18b55)!important;color:#111c28!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.65),0 6px 20px rgba(196,163,100,.25)!important}
.console-grid{background:linear-gradient(145deg,#0b1420,#0a111b 62%,#0c1825)!important}
.nav-rail{background:linear-gradient(180deg,#172536 0%,#101b2a 50%,#0b1420 100%)!important;border-right:1px solid #405269!important;color:#dbe5ef!important;box-shadow:inset -1px 0 0 rgba(222,190,124,.06)!important}
.rail-brand{border-bottom:1px solid rgba(151,178,202,.19)!important}
.rail-brand-title{color:#e2eaf2!important}
.rail-collapse,.channel-avatar{border-color:#435a70!important;background:linear-gradient(145deg,#223449,#142233)!important;color:#d4dfeb!important}
.rail-collapse:hover{border-color:#d4b574!important;background:#263a50!important}
.rail-label{color:#9eafc0!important}
.rail-channel{color:#c7d4e1!important}
.rail-channel.active{border-color:rgba(219,190,126,.48)!important;background:linear-gradient(100deg,rgba(72,99,128,.48),rgba(24,42,62,.72))!important;color:#f3e4bd!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),inset 2px 0 #d8b873,0 0 17px rgba(151,178,204,.07)!important}
.rail-channel.active:before{background:linear-gradient(180deg,#f4dfa5,#b89155)!important;box-shadow:0 0 9px rgba(216,184,115,.32)!important}
.rail-channel.active .channel-avatar{border-color:#bba06c!important;background:linear-gradient(145deg,#40566e,#1a2a3b)!important;color:#f2e4bf!important}
.rail-channel:hover,.rail-folder:hover{border-color:rgba(150,181,208,.2)!important;background:rgba(98,130,164,.12)!important;color:#f2f6fa!important}
.rail-folder{color:#c1cedc!important}
.rail-folder.active{border-color:rgba(216,184,115,.36)!important;background:linear-gradient(100deg,rgba(64,91,119,.5),rgba(25,43,63,.62))!important;color:#f1dfae!important;box-shadow:inset 2px 0 #d8b873!important}
.rail-folder.active:before{background:linear-gradient(180deg,#f0d99d,#bd9c61)!important}
.rail-label,.folder-count,.channel-count{color:#cfb77f!important}
.rail-divider,.rail-bottom{border-color:rgba(142,169,194,.2)!important}
.rail-bottom{color:#aebdca!important}
.message-workspace{background:linear-gradient(145deg,#121f2d,#0e1926 58%,#0c1622)!important;border-right:1px solid #3b5065!important}
.workspace-heading{background:linear-gradient(150deg,#1a2a3a 0%,#132233 55%,#101c2a 100%)!important;border-bottom:1px solid #40566b!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.045)!important}
.workspace-heading:before{display:block!important;left:22px!important;width:55px!important;height:2px!important;background:linear-gradient(90deg,#f2dfa8,#c4a268 68%,transparent)!important;box-shadow:0 0 10px rgba(220,190,126,.22)!important}
.eyebrow,.workspace-code{color:#9aafc2!important}
.workspace-heading h1{color:#e4edf6!important;text-shadow:0 2px 15px rgba(102,140,177,.12)!important}
.workspace-subtitle{color:#95a8ba!important}
.workspace-stat span{color:#8398ac!important}.workspace-stat strong{color:#e1c98e!important}
.list-caption{background:#101c29!important;border-bottom:1px solid #344a60!important;color:#9eb0c1!important}
.list-caption-left i{background:#d9bc7d!important;box-shadow:0 0 8px rgba(218,184,115,.35)!important}
.list-caption span:last-child{color:#9eafbf!important}
.filter-switch{border-color:#3c5166!important}
.filter-tab{color:#8499ad!important}.filter-tab.active{background:linear-gradient(135deg,#2c435b,#1b2f44)!important;color:#f0dca4!important;border:1px solid rgba(217,187,122,.34)!important}
.thread-list{background:linear-gradient(180deg,#0e1926,#0c1622)!important;scrollbar-color:#40576c transparent!important}
.thread-list::-webkit-scrollbar-thumb,.message-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#8d9faf,#4a637b)!important}
.thread{border-bottom:1px solid rgba(99,125,149,.19)!important;color:#dce6ef!important}
.thread:hover{border-color:rgba(130,164,196,.25)!important;background:linear-gradient(100deg,rgba(80,117,153,.18),rgba(35,57,80,.12))!important}
.thread.selected{border-color:rgba(218,187,122,.43)!important;background:linear-gradient(100deg,rgba(68,94,121,.45),rgba(29,49,70,.55))!important;box-shadow:inset 3px 0 #dfc47e,0 0 18px rgba(106,143,177,.08)!important}
.thread-index{border:1px solid #40586e!important;background:linear-gradient(145deg,#273c52,#142437)!important;color:#c6d5e2!important}
.thread.unread .thread-index{border-color:#b99a61!important;background:linear-gradient(145deg,#4a4c46,#1d2c3a)!important;color:#f1dca3!important}
.thread-sender,.thread.unread .thread-sender{color:#e2ebf3!important}
.thread-date{color:#8fa3b6!important}
.thread-subject{color:#dbe6f0!important}
.thread-preview{color:#91a4b7!important}
.thread-unread{background:linear-gradient(135deg,#345879,#1d3b59)!important;color:#e7f0f7!important;border:1px solid rgba(132,170,204,.35)!important}
.thread-tag{border:1px solid #3d5368!important;background:#1a2a3c!important;color:#b6c8d8!important}
.thread-tag.draft-tag{border-color:#ac925e!important;background:#2b2a25!important;color:#e5ce98!important}
.custom-label-tag{color:#dbe3ec!important;border-color:color-mix(in srgb,var(--label-color) 55%,#40556a)!important;background:color-mix(in srgb,var(--label-color) 18%,#172537)!important}
.thread-state-tag{background:#1d2d40!important;border-color:#536b80!important}
.state-star{color:#f0d58e!important;border-color:#bda36c!important;background:#302d25!important}
.state-flag{color:#e1ad8c!important;border-color:#9b7259!important;background:#30251f!important}
.state-pin{color:#b4cbe0!important;border-color:#607d99!important;background:#1d3042!important}
.state-snooze{color:#b5c5d6!important;border-color:#65798d!important;background:#202d3c!important}
.thread-select{background:rgba(115,147,177,.045)!important}
.thread-select input,.bulk-select-all input{accent-color:#d9bc7d!important}
.thread-row{border-bottom-color:rgba(115,145,171,.19)!important}
.stream-empty{border:1px solid #34495d!important;background:linear-gradient(145deg,#172638,#101c2b)!important;color:#a9b9c8!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.035)!important}
.stream-empty-title{color:#e2ebf4!important}.stream-empty p{color:#95a8ba!important}
.list-loading,.reader-loading{color:#a0b2c2!important}
.list-loading i,.reader-loading i{background:#d9bc7d!important;box-shadow:0 0 12px rgba(218,184,115,.42)!important}
.list-more button{border-color:#425a70!important;background:linear-gradient(145deg,#1d3044,#122235)!important;color:#d2dfeb!important}
.list-more button:hover{border-color:#d3b675!important;color:#f2dfab!important}
.mail-splitter{background:linear-gradient(180deg,#0d1723,#1a2a3a,#0d1723)!important}
.mail-splitter:before{background:linear-gradient(180deg,transparent,#c9aa6f 28%,#7894ae 72%,transparent)!important}
.mail-splitter span{background:linear-gradient(180deg,#f2dda0,#748ea8)!important;box-shadow:0 0 10px rgba(215,184,115,.23)!important}
.reader{background:linear-gradient(145deg,#101b29,#0c1622)!important;color:#e2ebf3!important}
.reader-empty{background:radial-gradient(ellipse at 50% 45%,rgba(60,89,118,.2),transparent 55%),linear-gradient(145deg,#101c2a,#0b1521)!important;color:#dce6ef!important}
.reader-empty-icon{border:1px solid #b99a60!important;background:linear-gradient(145deg,#26394d,#111f2e)!important;color:#e4c982!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 8px 24px rgba(0,0,0,.28),0 0 18px rgba(211,179,109,.08)!important}
.reader-empty-icon svg{stroke:#e4c982!important}
.empty-content .eyebrow{color:#d8bd81!important}
.empty-content h2{color:#e8edf2!important;text-shadow:0 4px 20px rgba(154,179,203,.13)!important}
.empty-content p{color:#a2b2c1!important}
.empty-shortcuts span{color:#a0afbd!important}
.empty-shortcuts kbd{border-color:#42576a!important;background:linear-gradient(145deg,#1c2c3e,#111e2c)!important;color:#dfc887!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)!important}
.reader-head{background:linear-gradient(145deg,#1a2a3c 0%,#122133 52%,#0f1b29 100%)!important;border-bottom:1px solid #43596e!important;color:#e5edf5!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05)!important}
.reader-topbar{border-color:rgba(150,174,196,.12)!important}
.reader-back{border-color:#50667a!important;background:linear-gradient(145deg,#25394d,#142438)!important;color:#d1deea!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)!important}
.reader-back:hover{border-color:#e1c27b!important;background:#2c4157!important;color:#f4e3b7!important}
.reader-back span{color:#e1c27b!important}
.reader-path{color:#9aafc2!important}.reader-path i{background:#d8bb7d!important;box-shadow:0 0 8px rgba(216,187,125,.4)!important}
.reader-tools .reader-action,.reader-more-trigger{border-color:#4b6278!important;background:linear-gradient(145deg,#26394c,#142335)!important;color:#c3d1df!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 2px 5px rgba(0,0,0,.2)!important}
.reader-tools .reader-action:hover,.reader-more[open]>.reader-more-trigger{border-color:#e1c47e!important;background:linear-gradient(145deg,#344b62,#1b2d41)!important;color:#f2dc9c!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 0 12px rgba(214,185,119,.12)!important}
.reader-tools .reader-action[aria-pressed="true"]{border-color:#c2a76d!important;background:linear-gradient(145deg,#3a3b34,#202e3b)!important;color:#f0d794!important}
.reader-more-menu{border:1px solid #718094!important;background:linear-gradient(145deg,#1b2a3b,#101b29)!important;box-shadow:0 20px 55px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.06)!important}
.reader-more-menu .reader-action{border:0!important;background:transparent!important;color:#d1dce7!important;box-shadow:none!important}
.reader-more-menu .reader-action:hover{background:rgba(117,151,184,.15)!important;color:#f0d99f!important}
.reader-more-menu .snooze-menu-items{border-color:#3c5369!important}
.reader-more-menu .snooze-menu-items button{background:transparent!important;color:#b9c8d6!important}
.reader-more-menu .snooze-menu-items button:hover{background:rgba(111,146,180,.16)!important;color:#f0d797!important}
.reader-title-wrap{color:#e2ebf4!important}
.reader-kicker{color:#9eafbf!important}
.reader-subject{color:#edf2f7!important;text-shadow:0 3px 18px rgba(109,145,180,.12)!important}
.reader-from{color:#a8b8c7!important}.reader-from span{color:#d8bc7b!important}
.message-scroll{background:radial-gradient(ellipse at 60% 0%,rgba(55,83,112,.16),transparent 55%),linear-gradient(180deg,#0e1926,#0b1420)!important;scrollbar-color:#50687d transparent!important}
.message{position:relative;overflow:hidden;border:1px solid #3c5268!important;background:linear-gradient(145deg,#19293a 0%,#142335 58%,#101e2e 100%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.055),0 9px 25px rgba(0,0,0,.2)!important}
.message:before{content:"";position:absolute;top:0;left:24px;right:24px;height:1px;background:linear-gradient(90deg,transparent,rgba(242,218,158,.72),rgba(128,164,197,.42),transparent);pointer-events:none}
.message-head{border-bottom:1px solid rgba(133,159,183,.2)!important}
.avatar{border-color:#728398!important;background:linear-gradient(145deg,#41556c,#1a2b3e)!important;color:#efdcaa!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)!important}
.message-name{color:#e4edf5!important}
.message-address{color:#9eafbf!important}
.message-time{color:#97a9bb!important}
.message-recipient{border-color:rgba(137,162,185,.15)!important}
.message-recipient span{color:#8196aa!important}
.message-recipient strong{color:#c2cfdb!important}
.message-body{color:#d7e2ed!important}
.message-body pre{color:#d7e2ed!important}
.message-body .message-plain{color:#d8e3ee!important}
.attachment-link{border-color:#52677b!important;background:linear-gradient(145deg,#22364a,#142538)!important;color:#d5e0e9!important}
.attachment-link:hover{border-color:#dfc17b!important;background:#2a4056!important;color:#f1dda5!important}
.internal-notes{border:1px solid #536c80!important;border-left:3px solid #d2b575!important;background:linear-gradient(145deg,#17283a,#112132)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)!important}
.internal-notes-head .eyebrow{color:#d5bf87!important}
.internal-notes-head strong{color:#e1eaf2!important}
.internal-notes-head small{color:#9caebe!important}
.internal-only{border-color:#a58d5e!important;background:#2b2c2a!important;color:#e5cf97!important}
.internal-note{border-color:#40576d!important;background:#1b2d40!important}
.internal-note-meta strong{color:#dbe5ed!important}
.internal-note-meta time{color:#97a9b8!important}
.internal-note-meta button{color:#d4b878!important}
.internal-note-meta button:hover{background:rgba(210,182,117,.12)!important;color:#f0dca6!important}
.internal-note p{color:#cbd8e4!important}
.internal-notes-empty,.internal-notes-loading{color:#9aaebe!important}
.internal-note-form{border-color:#3d5369!important}
.internal-note-form label{color:#c1cfdc!important}
.internal-note-form textarea{border-color:#4b6278!important;background:#0d1927!important;color:#e2eaf2!important}
.internal-note-form textarea::placeholder{color:#758ba0!important}
.internal-note-form textarea:focus{border-color:#dcc17e!important;box-shadow:0 0 0 3px rgba(216,184,115,.1)!important}
.internal-note-actions>span{color:#8599ac!important}
.internal-note-submit{border:1px solid #dfc17e!important;background:linear-gradient(135deg,#ecdcae,#b89962)!important;color:#192431!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.55)!important}
.reply-box{background:linear-gradient(180deg,#132235,#0c1724)!important;border-top:1px solid #53677b!important;box-shadow:0 -8px 28px rgba(0,0,0,.16)!important}
.reply-collapsed{border:1px solid #4c647a!important;background:linear-gradient(115deg,#1b2c40,#111f30)!important;color:#dce6ef!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 3px 12px rgba(0,0,0,.18)!important}
.reply-collapsed:hover{border-color:#d8bb78!important;background:linear-gradient(115deg,#263b52,#16283c)!important}
.reply-collapsed-mark{border-color:#b59a62!important;background:linear-gradient(145deg,#35485b,#172739)!important;color:#e7cd8c!important}
.reply-collapsed-copy strong{color:#e2ebf3!important}
.reply-collapsed-copy small{color:#9aafc1!important}
.reply-collapsed-action{border:1px solid #e5cc8d!important;background:linear-gradient(135deg,#f1e1ac,#c5a46a 55%,#a88554)!important;color:#172331!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 3px 10px rgba(195,164,103,.16)!important}
.reply-inner{border:1px solid #53697e!important;background:linear-gradient(145deg,#1a2b3e,#101d2b)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 5px 16px rgba(0,0,0,.22)!important}
.reply-topline{color:#a1b2c1!important}.reply-topline>span:nth-child(2){color:#d9c28b!important}
.reply-collapse{border-color:#50667a!important;background:#1b2d40!important;color:#d6e0ea!important}
.reply-to{color:#9aabbb!important}.reply-to strong{color:#e0e9f1!important}
.reply-inner textarea{border:1px solid #465d73!important;background:linear-gradient(145deg,#0e1a28,#111f30)!important;color:#e5edf5!important}
.reply-inner textarea::placeholder{color:#788da2!important}
.reply-inner textarea:focus{border-color:#d5b777!important;box-shadow:0 0 0 3px rgba(216,184,115,.1)!important}
.reply-all-toggle{color:#b7c6d4!important}.reply-all-toggle input{accent-color:#d6b779!important}
.send-btn{border:1px solid #ead49a!important;background:linear-gradient(135deg,#f2e3b6 0%,#cfb176 45%,#a78754 100%)!important;color:#172331!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 4px 14px rgba(196,166,106,.17)!important}
.send-btn:hover{background:linear-gradient(135deg,#fff0c4,#dfc48a 48%,#b8955f)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 6px 17px rgba(196,166,106,.24)!important}
.modal-backdrop{background:rgba(3,8,14,.78)!important;backdrop-filter:blur(12px)!important}
.modal{border:1px solid #596f84!important;background:linear-gradient(145deg,#1a2b3d,#101c2b 70%,#0d1724)!important;color:#e0e9f2!important;box-shadow:0 30px 100px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.06)!important}
.modal-head{border-bottom:1px solid #40566b!important}
.modal-head strong{color:#e3ebf3!important}
.modal-head .eyebrow{color:#d2bb84!important}
.compose-label{color:#b2c1cf!important}
.compose input:not([type=file]),.compose textarea{border:1px solid #455d73!important;background:#0d1927!important;color:#e4edf5!important}
.compose input::placeholder,.compose textarea::placeholder{color:#7e93a7!important}
.compose input:focus,.compose textarea:focus{border-color:#dcc17e!important;box-shadow:0 0 0 3px rgba(216,184,115,.1)!important}
.compose-foot .hint{color:#91a4b6!important}
.compose-secondary{border-color:#4b6175!important;background:linear-gradient(145deg,#22354a,#142437)!important;color:#d3dee8!important}
.compose-secondary:hover{border-color:#d8bb79!important;background:#2b4055!important;color:#f0d99d!important}
.toast{border:1px solid #65788a!important;background:linear-gradient(135deg,#27394c,#122235)!important;color:#f1e6c9!important;box-shadow:0 12px 34px rgba(0,0,0,.4)!important}
.notification-intro,.labels-modal-intro{border:1px solid #455d72!important;background:linear-gradient(145deg,#1d3044,#142438)!important}
.notification-intro strong,.labels-modal-intro strong{color:#e5edf5!important}
.notification-intro p,.labels-modal-intro p{color:#a1b2c1!important}
.notification-orbit,.labels-modal-icon{border-color:#b89b64!important;background:linear-gradient(145deg,#35495c,#17283a)!important;color:#e6cb8b!important}
.notification-master{border-color:#3c5369!important}
.notification-master strong,.notification-channel-copy strong{color:#dbe5ee!important}
.notification-master small,.notification-channel-copy small{color:#95a9bb!important}
.notification-channel-row{border-color:#3c5369!important}
.notification-channel-index{color:#dfc17e!important}
.notification-channel-index.support-index{color:#9abbd7!important}
.notification-status{border-color:#455d72!important;background:#17283a!important;color:#c2d0dc!important}
.notification-footnote{color:#91a4b6!important}
.labels-modal,.command-modal{background:linear-gradient(145deg,#1a2b3d,#101c2b)!important;color:#e2eaf2!important}
.labels-section-heading{color:#9aafc1!important}
.label-choice{border-color:#425a70!important;background:#17283b!important;color:#dce6ef!important}
.labels-create-form label{color:#b4c4d2!important}
.labels-create-form input:not([type=color]){border-color:#455c72!important;background:#0e1a28!important;color:#e3ebf3!important}
.labels-create-form button,.labels-save{border:1px solid #e4ca8b!important;background:linear-gradient(135deg,#ecdbaa,#c0a16b)!important;color:#172432!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.5)!important}
.labels-modal-note{color:#92a6b7!important}
.command-search-row,.command-palette-heading,.command-results{border-color:#40566b!important;background:#101d2b!important;color:#dce6ef!important}
.command-search-row input{background:transparent!important;color:#e2ebf3!important}
.command-search-row input::placeholder{color:#7f94a8!important}
.command-search-row kbd,.command-search-row button{border-color:#4a6278!important;background:#1b2d40!important;color:#c7d4e0!important}
.command-palette-heading{color:#d3bd84!important}
.command-palette-heading small,.command-palette-footer{color:#91a5b7!important}
.command-result{border-color:transparent!important;color:#dce6ef!important}
.command-result:hover,.command-result.active{border-color:rgba(216,184,115,.38)!important;background:linear-gradient(100deg,rgba(73,100,128,.3),rgba(25,44,64,.5))!important}
.command-result .command-result-title{color:#e5edf5!important}
.command-palette-footer{border-color:#40566b!important;background:#0c1724!important}
.search-help-panel{border-color:#51677c!important;background:linear-gradient(145deg,#1d3044,#101c2b)!important;color:#dfe8f0!important}
.search-help-panel strong{color:#e3ca8d!important}
.search-help-panel p{color:#c1cfdb!important}
.search-help-panel code{color:#f0d99e!important}
.search-help-panel small{border-color:#435a70!important;color:#99adbf!important}
.bulk-toolbar{border-color:#3c5268!important;background:linear-gradient(90deg,#192b3e,#111e2d)!important;color:#dce6ef!important}
.bulk-select-all{color:#cdd9e4!important}#selected-count{color:#e4ca8c!important}
.bulk-actions button,.bulk-clear{border-color:#4b6379!important;background:linear-gradient(145deg,#25394e,#15263a)!important;color:#dbe5ed!important}
.bulk-actions button:hover,.bulk-clear:hover{border-color:#dfc17e!important;color:#f1dda6!important;background:#30465c!important}
.thread-row{border-color:rgba(122,151,177,.18)!important}
.thread-row:hover .thread-select,.thread-row.is-selected .thread-select{background:rgba(216,184,115,.08)!important}
.thread-row.is-selected .thread-select input{filter:drop-shadow(0 0 4px rgba(216,184,115,.35))!important}
.folder-disclosure{border-color:#4a6278!important;background:linear-gradient(145deg,#1d3044,#132235)!important;color:#dce6ef!important}
.folder-disclosure[aria-expanded="true"]{border-color:#d4b675!important;background:#23384e!important;box-shadow:0 3px 13px rgba(0,0,0,.25)!important}
.folder-disclosure-icon{stroke:#d5b978!important}
.folder-disclosure-copy strong{color:#d3dfeb!important}.folder-disclosure-copy small{color:#8fa4b7!important}
.folder-current{border-color:#b69b65!important;background:#2b2d2d!important;color:#e7d29a!important}
.folder-disclosure-chevron{stroke:#a9bac9!important}
.folder-options>.folder-tab{border-color:#435a70!important;background:#152639!important;color:#c4d2df!important}
.folder-options>.folder-tab.active{border-color:#d4b777!important;background:linear-gradient(145deg,#35475a,#1a2b3e)!important;color:#f0dba1!important}
.folder-options>.folder-tab[data-folder="sent"].active{border-color:#7f9bb5!important;background:#1c3449!important;color:#c5dced!important}
.folder-options>.mobile-manage-labels{border-color:#a58c5d!important;background:#1a2a3c!important;color:#e0c98f!important}
.mobile-label{border-color:#455c72!important;background:#18293b!important;color:#d0dce7!important}
.mobile-label.active{border-color:#d2b575!important;background:#2b3540!important;color:#f0d79b!important}
.labels-none-mobile{color:#91a6b8!important}
.bulk-label-actions button{border-color:#c6a96e!important;background:linear-gradient(135deg,#e7d5a5,#b9955d)!important;color:#152333!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.52)!important}
.reader-more-menu .snooze-menu-items button:focus-visible{outline:2px solid #e1c47f!important}
@media(max-width:640px){
 .command-bar{background:linear-gradient(180deg,#172536,#0d1724)!important;border-bottom-color:#43586d!important}
 .workspace-heading{background:linear-gradient(145deg,#1a2b3d,#101e2e)!important}
 .folder-strip{background:linear-gradient(90deg,#101d2b,#142438)!important;border-color:#394f64!important}
 .thread{border-color:rgba(116,145,171,.18)!important}
 .reader-head{background:linear-gradient(145deg,#1b2d40,#101d2c)!important}
 .message-scroll{background:linear-gradient(180deg,#0e1926,#0a1420)!important}
 .reply-box{background:linear-gradient(180deg,#142438,#0c1724)!important}
 .message{padding:14px 13px 15px}
}
@media(min-width:641px){
 .nav-rail{box-shadow:inset -1px 0 0 rgba(216,184,115,.055)!important}
 .message-workspace,.reader{box-shadow:inset 0 1px 0 rgba(255,255,255,.018)!important}
}
@media(prefers-reduced-motion:reduce){
 .command-bar:after,.brand-emblem:before{animation:none!important}
}


/* Obsidian Black: no pale surfaces; metallic blue undertones and restrained gold trim */
:root{color-scheme:dark!important;--void:#04070c!important;--black:#060b12!important;--graphite:#080e16!important;--panel:#0b1420!important;--line:#26394d!important;--silver:#dce5ef!important;--muted:#8094a8!important;--ember:#d8b873!important;--steel:#8196ab!important;--midnight:#04080e!important;--blue:#112237!important}
html,body{background:#04070c!important;color:#dce5ef!important;color-scheme:dark!important}
body{background:radial-gradient(ellipse at 50% -32%,rgba(35,62,90,.13),transparent 58%),linear-gradient(145deg,#04070c,#070d15 60%,#04080e)!important}
.app,.console-grid{background:#050a11!important}
.command-bar{background:linear-gradient(180deg,#0a111a,#050a11)!important;border-bottom:1px solid #2e4358!important}
.command-bar:after{background:linear-gradient(90deg,#f0dca2,#c4a56b 38%,rgba(107,141,175,.32) 78%,transparent)!important;box-shadow:0 0 10px rgba(218,187,122,.25)!important}
.brand-name{color:#e4ebf3!important}.brand-name span{color:#ddc17e!important}.brand-meta{color:#8b9eb1!important}
.search-console{background:#060c14!important;border-color:#30475d!important;color:#dbe5ef!important}
.command-action{background:linear-gradient(145deg,#101b28,#070d15)!important;border-color:#354b61!important;color:#bdcad8!important}
.compose-primary{background:linear-gradient(135deg,#f1e0ad,#c5a46b 55%,#94754c)!important;border-color:#e7ce91!important;color:#111a24!important}
.nav-rail{background:linear-gradient(180deg,#0a1420,#050a11)!important;border-right-color:#30455a!important}
.rail-channel.active,.rail-folder.active{background:linear-gradient(100deg,#14263a,#080f19)!important;border-color:#806c49!important;color:#f0dfb3!important}
.rail-channel.active:before,.rail-folder.active:before{background:linear-gradient(180deg,#f0dda2,#b6975d)!important;box-shadow:0 0 8px rgba(218,187,122,.18)!important}
.rail-folder,.rail-channel,.rail-bottom{color:#b7c5d3!important}.rail-label,.folder-count,.channel-count{color:#bea66f!important}
.message-workspace{background:#060c14!important;border-right-color:#293e52!important}
.workspace-heading{background:linear-gradient(145deg,#0d1825,#060c14)!important;border-bottom-color:#2c4156!important}
.workspace-heading h1{color:#e4ecf4!important}.workspace-subtitle{color:#899eb2!important}
.list-caption{background:#070e17!important;border-bottom-color:#263b50!important;color:#94a8ba!important}
.thread-list{background:#060c14!important}
.thread{border-bottom-color:#202f42!important}
.thread:hover{background:linear-gradient(100deg,rgba(58,86,116,.12),rgba(10,20,32,.12))!important}
.thread.selected{background:linear-gradient(100deg,rgba(35,58,82,.42),rgba(7,14,23,.92))!important;border-color:rgba(211,180,112,.38)!important;box-shadow:inset 3px 0 #d8b873!important}
.thread-index{background:linear-gradient(145deg,#132236,#070e17)!important;border-color:#344a60!important;color:#c6d3df!important}
.thread-sender,.thread.unread .thread-sender{color:#e0e8f1!important}.thread-subject{color:#dce6f0!important}.thread-preview{color:#8398ac!important}.thread-date{color:#8094a8!important}
.thread-tag,.thread-state-tag{background:#0b1521!important;border-color:#30465c!important;color:#b2c2d1!important}
.filter-tab.active{background:#0c1927!important;border-color:#9c8354!important;color:#e8d39a!important}
.stream-empty{background:linear-gradient(145deg,#0a1420,#060c14)!important;border-color:#30465c!important}
.stream-empty-title{color:#e1eaf3!important}.stream-empty p{color:#8da2b6!important}
.reader,.message-scroll{background:#060c14!important;color:#e0e9f2!important}
.reader-head{background:linear-gradient(145deg,#0d1927,#060c14)!important;border-bottom-color:#354b60!important}
.reader-subject{color:#edf3f8!important}
.reader-tools .reader-action,.reader-tools .reader-more-trigger{background:linear-gradient(145deg,#122134,#080f19)!important;border-color:#3b5269!important;color:#c5d2df!important}
.reader-tools .reader-action:hover,.reader-tools .reader-more[open]>.reader-more-trigger{border-color:#dfc27e!important;color:#f0dba2!important;background:#17283a!important}
.message-scroll{background:#050a11!important}
.message{background:linear-gradient(145deg,#0d1825,#080f18)!important;border-color:#2e4358!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.025),0 8px 22px rgba(0,0,0,.26)!important}
.message:before{background:linear-gradient(90deg,transparent,rgba(227,199,140,.38),rgba(109,144,177,.22),transparent)!important}
.message-name{color:#e3ebf3!important}.message-address,.message-time{color:#8da2b6!important}
.message-recipient{border-color:#22364a!important}.message-recipient span{color:#7d93a9!important}.message-recipient strong{color:#b4c4d3!important}
.message-body,.message-body pre,.message-body .message-plain{color:#dbe5ef!important}
.message-body iframe,.message-html-frame{display:block;width:100%;max-width:100%;min-height:0;border:1px solid #30465c!important;border-radius:10px;background:#070b12!important;color:#dce6f1!important;color-scheme:dark!important;overflow:hidden}
.attachment-link{background:#0d1825!important;border-color:#344a60!important;color:#d0dce8!important}
.internal-notes{background:linear-gradient(145deg,#0d1927,#080f18)!important;border-color:#3d5369!important;border-left-color:#c8a968!important}
.internal-notes-head strong,.internal-note p{color:#dbe5ef!important}.internal-notes-head small,.internal-notes-empty{color:#8da2b6!important}
.internal-only{background:#1b1c19!important;border-color:#90794d!important;color:#dfc78d!important}
.internal-note{background:#0e1926!important;border-color:#30465c!important}.internal-note-meta strong{color:#dce6ef!important}
.internal-note-form{border-color:#293e53!important}.internal-note-form label{color:#b0bfcd!important}
.internal-note-form textarea,.reply-inner textarea,.compose input:not([type=file]),.compose textarea,.labels-create-form input:not([type=color]){background:#060c14!important;border-color:#344a60!important;color:#e0e9f2!important}
.reply-box{background:linear-gradient(180deg,#0a1420,#050a11)!important;border-top-color:#344a60!important}
.reply-collapsed,.reply-inner{background:linear-gradient(145deg,#0d1927,#070e17)!important;border-color:#354b61!important;color:#dce6f0!important}
.reply-collapsed-copy strong{color:#e2ebf4!important}.reply-collapsed-copy small{color:#8da2b6!important}
.reply-collapsed-action,.send-btn,.labels-save,.labels-create-form button,.internal-note-submit{background:linear-gradient(135deg,#f1e1b2,#c5a66f 52%,#96784f)!important;border-color:#ead49a!important;color:#101a25!important}
.reply-inner textarea::placeholder,.compose textarea::placeholder,.compose input::placeholder{color:#71869a!important}
.modal,.labels-modal,.command-modal{background:linear-gradient(145deg,#0d1927,#060c14)!important;border-color:#3d536a!important;color:#dce6f0!important}
.modal-head,.notification-master,.notification-channel-row,.labels-section-heading{border-color:#293e53!important;color:#a9bac9!important}
.modal-head strong,.notification-master strong,.notification-channel-copy strong{color:#e0e9f2!important}
.notification-intro,.labels-modal-intro,.label-choice,.notification-status{background:#091522!important;border-color:#30465c!important;color:#c6d3de!important}
.command-search-row,.command-palette-heading,.command-results,.command-palette-footer{background:#060c14!important;border-color:#293e53!important;color:#d4dfeb!important}
.command-search-row input{background:transparent!important;color:#e2ebf3!important}
.command-result:hover,.command-result.active{background:#102034!important;border-color:#9e8758!important}
.bulk-toolbar,.bulk-actions button,.bulk-clear{background:#0d1825!important;border-color:#30465c!important;color:#dce6ef!important}
.folder-disclosure,.folder-options>.folder-tab,.mobile-label{background:#091522!important;border-color:#30465c!important;color:#c8d5e0!important}
.folder-options>.folder-tab.active,.mobile-label.active{background:#13243a!important;border-color:#b69b65!important;color:#e9d59b!important}
.toast{background:#102035!important;border-color:#586f84!important;color:#f0e4c6!important}
@media(max-width:640px){.command-bar{background:linear-gradient(180deg,#0a131e,#050a11)!important}.message-workspace{background:#060c14!important}.workspace-heading,.folder-strip{background:#080f18!important;border-color:#24384d!important}.reader-head{background:linear-gradient(145deg,#0d1927,#060c14)!important}.message-scroll{background:#050a11!important}.reply-box{background:#080f18!important}.message-html-frame{background:#070b12!important}}

/* Unified mail landing — Outlook navigation, Gmail-style conversation scanning */
.mobile-nav-toggle{display:none}.nav-backdrop{display:none}
@media(min-width:641px){
 .mailbox-selector{display:none!important}
 .folder-strip{display:flex!important;align-items:center;gap:5px;padding:9px 13px;background:#070c13;border-bottom:1px solid #26394c;overflow-x:auto}
 .folder-disclosure{display:none!important}
 .folder-options{display:flex!important;align-items:center;gap:4px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
 .folder-options::-webkit-scrollbar{display:none}
 .folder-options>.folder-tab{display:inline-flex;align-items:center;gap:7px;min-height:34px;height:34px;padding:0 10px;white-space:nowrap;border:1px solid transparent;border-radius:8px;background:transparent;color:#8ea2b6;font:700 10px Manrope,"Segoe UI",sans-serif;letter-spacing:0}
 .folder-options>.folder-tab.active{border-color:rgba(214,184,120,.46);background:linear-gradient(145deg,#17283a,#0b1521);color:#ead69e;box-shadow:inset 0 1px 0 rgba(255,255,255,.045)}
 .folder-options>.folder-tab svg{width:14px;height:14px}
 .folder-options>.mobile-custom-labels,.folder-options>.mobile-manage-labels{display:none!important}
 .workspace-heading{padding:19px 22px 14px;background:linear-gradient(145deg,#0c1723,#060c14);border-bottom:1px solid #293e52}
 .workspace-heading:before{width:54px;height:2px;background:linear-gradient(90deg,#e5cd91,#9d8455 72%,transparent)}
 .workspace-title-row{margin-top:6px;align-items:center}
 .workspace-heading h1{font-size:25px;letter-spacing:-.045em}
 .workspace-subtitle{margin-top:5px;font:10px Manrope,"Segoe UI",sans-serif;color:#8fa3b7}
 .workspace-stat{gap:2px}.workspace-stat span{font-size:7px;color:#7d92a7}.workspace-stat strong{font-size:15px;color:#e3ca8e}
 .list-caption{height:42px;padding:0 16px;background:#070e17;border-bottom:1px solid #273b50}
 .list-caption-left{font:750 9px Manrope,"Segoe UI",sans-serif;letter-spacing:.1em;color:#a9b9c8}
 .list-caption-right{gap:7px}.list-order{display:none}
 .filter-switch{margin-left:auto;border:0;padding:0;gap:3px}
 .filter-tab{height:28px;padding:0 10px;border:1px solid transparent;border-radius:7px;color:#8499ad;font:700 9px Manrope,"Segoe UI",sans-serif;letter-spacing:0}
 .filter-tab.active{border-color:#5a6570;background:#162436;color:#e8d7a8}
 .density-toggle{height:28px;padding:0 9px;border:1px solid #354b61;border-radius:7px;background:#0c1724;color:#b9c7d4;font:750 8px Manrope,"Segoe UI",sans-serif}
 .thread-list{padding:0;background:#060c14}
 .thread-row{display:grid;grid-template-columns:30px minmax(0,1fr) 34px;align-items:center;gap:6px;min-height:82px;padding:0 12px;border-bottom:1px solid rgba(104,132,157,.2);background:transparent}
 .thread-row:hover{background:linear-gradient(90deg,rgba(66,96,128,.17),rgba(10,20,32,.06))}
 .thread-row.is-selected{background:linear-gradient(90deg,rgba(55,81,109,.32),rgba(8,15,24,.65))}
 .thread-select{grid-column:1;grid-row:1;display:flex;align-items:center;justify-content:center;width:27px;flex:none;margin:0;background:transparent}
 .thread-select input{width:15px;height:15px;accent-color:#d9bc7d}
 .thread{grid-column:2;grid-row:1;display:grid;grid-template-columns:40px minmax(0,1fr);align-items:center;gap:11px;min-width:0;min-height:76px;padding:10px 0;border:0;border-radius:0;background:transparent}
 .thread:hover,.thread.selected{border:0;background:transparent;box-shadow:none}
 .thread:after,.thread-signal,.thread-open{display:none!important}
 .thread-index{grid-column:1;grid-row:1;width:38px;height:38px;display:grid;place-items:center;align-self:start;margin:3px 0 0;padding:0;border:1px solid #42586e;border-radius:50%;background:linear-gradient(145deg,#20344a,#0b1521);color:#d7e3ed;font:800 13px Manrope,"Segoe UI",sans-serif}
 .thread.unread .thread-index{border-color:#b79b65;background:linear-gradient(145deg,#354153,#101b29);color:#f1dba1}
 .thread-main{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:3px;min-width:0;animation:none}
 .thread-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0}
 .thread-sender{color:#ccd8e3;font:700 12px/1.25 Manrope,"Segoe UI",sans-serif}
 .thread.unread .thread-sender{color:#f0f4f7;font-weight:850}
 .thread-date{flex:none;color:#8195a9;font:650 9px Manrope,"Segoe UI",sans-serif}
 .thread-subject{overflow:hidden;color:#e0e8f0;font:750 12px/1.35 Manrope,"Segoe UI",sans-serif;letter-spacing:-.015em;text-overflow:ellipsis;white-space:nowrap}
 .thread.unread .thread-subject{color:#f3f5f8;font-weight:850}
 .thread-preview{overflow:hidden;color:#879bad;font:500 10px/1.4 Manrope,"Segoe UI",sans-serif;text-overflow:ellipsis;white-space:nowrap}
 .thread-bottom{display:flex;align-items:center;gap:5px;min-height:14px;margin-top:2px;overflow:hidden}
 .thread-unread{padding:2px 6px;border:1px solid #52708a;border-radius:999px;background:#162d42;color:#c5dbed;font:750 8px Manrope,"Segoe UI",sans-serif;letter-spacing:0}
 .thread-tag{padding:2px 6px;border:1px solid #344b61;border-radius:999px;background:#0d1825;color:#9eb0c0;font:700 8px Manrope,"Segoe UI",sans-serif;letter-spacing:0;white-space:nowrap}
 .thread-tag.draft-tag{border-color:#a98b56;background:#26251f;color:#e5d099}
 .thread-star{grid-column:3;grid-row:1;justify-self:center;align-self:center;width:32px;height:40px;border:0;border-radius:8px;background:transparent;color:#748a9e;font:22px/1 Arial,sans-serif;cursor:pointer}
 .thread-star:hover{background:rgba(216,184,115,.09);color:#e2c57f}
 .thread-star[aria-pressed="true"]{color:#e5c77e;text-shadow:0 0 10px rgba(222,193,126,.25)}
 .stream-empty{margin:12px;padding:28px 18px;border:1px solid #2c4156;border-radius:12px;background:linear-gradient(145deg,#0d1825,#070e17)}
}
@media(max-width:640px){
 .command-bar{position:sticky;top:0;z-index:60;height:60px;flex-basis:60px;grid-template-columns:34px minmax(0,1fr) auto;gap:7px;padding:0 10px;background:linear-gradient(180deg,#0a111a,#050a11)!important;border-bottom:1px solid #2d4257!important}
 .mobile-nav-toggle{width:32px;height:36px;display:grid;place-items:center;border:1px solid transparent;border-radius:8px;background:transparent;color:#bdcad7}
 .mobile-nav-toggle svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
 .mobile-nav-toggle[aria-expanded="true"]{border-color:#b59a64;background:#172638;color:#e8d59e}
 .brand-lockup{min-width:0;gap:8px}.brand-emblem{width:35px;height:35px;flex-basis:35px}.brand-emblem .sonalit-sigil{width:34px;height:33px}
 .brand-name{font-size:10px;letter-spacing:.13em}.brand-meta{font-size:6px;letter-spacing:.08em}
 .command-actions{gap:4px}
 .search-console{width:31px;height:34px;min-width:31px;justify-content:center;padding:0;border:1px solid #263b50!important;border-radius:8px;background:#0a121d!important}
 .search-console:focus-within{position:absolute;left:54px;right:166px;top:12px;z-index:70;width:auto;height:36px;padding:0 8px;background:#0a121d!important;border:1px solid #b69b65!important}
 .search-console svg{width:15px;height:15px}.search-console input{display:none}.search-console:focus-within input{display:block;font-size:11px}
 .search-help-trigger,.palette-trigger{display:none!important}
 .command-action{width:32px;height:34px;min-width:32px;padding:0;border-radius:8px}
 .notification-trigger{display:grid}.compose-primary{width:35px;height:35px;min-width:35px;padding:0;border-radius:9px}
 .console-grid{display:block;position:relative;overflow:hidden;min-height:0}
 .message-workspace{position:absolute;inset:0;display:flex;flex-direction:column;width:100%;height:100%;border:0;background:#060c14!important}
 .nav-backdrop{display:block;position:fixed;inset:60px 0 0;z-index:48;border:0;background:rgba(0,0,0,.68);backdrop-filter:blur(4px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .2s,visibility .2s}
 .nav-rail{position:fixed;top:60px;bottom:0;left:0;z-index:49;display:flex!important;width:min(286px,87vw);height:auto;max-height:calc(100dvh - 60px);overflow-y:auto;overscroll-behavior:contain;padding:15px 13px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(180deg,#101d2b,#060c14)!important;border-right:1px solid #56697d!important;box-shadow:16px 0 45px rgba(0,0,0,.6),inset -1px 0 0 rgba(216,184,115,.07);transform:translateX(-110%);transition:transform .24s cubic-bezier(.2,.8,.2,1)}
 .console-grid.nav-open .nav-rail{transform:translateX(0)}.console-grid.nav-open .nav-backdrop{opacity:1;visibility:visible;pointer-events:auto}
 .nav-rail .rail-brand{padding:2px 5px 14px}.nav-rail .rail-brand-title{font-size:14px}.nav-rail .rail-collapse{display:none}
 .nav-rail .rail-channels{gap:5px;margin-top:12px}.nav-rail .rail-channel{min-height:53px;padding:7px 9px}
 .nav-rail .rail-label{margin:17px 8px 7px}.nav-rail .rail-folder{min-height:38px}
 .workspace-heading{display:block;padding:12px 15px 9px;background:linear-gradient(145deg,#0b1521,#060c14)!important;border-bottom:1px solid #2a3f54}
 .workspace-heading:before{left:15px;width:40px;height:2px;background:linear-gradient(90deg,#e6d19a,#9b8050,transparent)}
 .workspace-heading>.eyebrow{display:none}
 .workspace-title-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0}
 .workspace-heading h1{font-size:23px;line-height:1.1;font-weight:850;letter-spacing:-.045em;color:#e9eff5}
 .workspace-subtitle{max-width:66vw;margin-top:3px;overflow:hidden;color:#91a4b7;font:9px/1.35 Manrope,"Segoe UI",sans-serif;text-overflow:ellipsis;white-space:nowrap}
 .workspace-stat{display:flex;align-items:flex-end;gap:2px}.workspace-stat span{font-size:6px;color:#748ba0}.workspace-stat strong{font-size:11px;color:#e1c88e;white-space:nowrap}
 .mailbox-selector{display:grid!important;grid-template-columns:1fr 1fr;gap:6px;padding:7px 10px;background:#060c14;border-bottom:1px solid #273c51}
 .mailbox-select{position:relative;display:flex;align-items:center;gap:7px;min-width:0;min-height:38px;height:38px;padding:4px 8px;border:1px solid #30465b!important;border-radius:9px;background:linear-gradient(145deg,#0d1926,#080f18)!important}
 .mailbox-select:after{left:8px;right:8px;bottom:0;width:auto;height:2px;background:transparent;transition:none}
 .mailbox-select.active{border-color:#b79b65!important;background:linear-gradient(145deg,#18283a,#0b1521)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
 .mailbox-select.active:after{background:linear-gradient(90deg,#f0d99c,#c1a166,transparent)}
 .mailbox-code{width:25px;height:25px;display:grid;place-items:center;border:1px solid #4b6278!important;border-radius:50%;background:#152538;color:#cbd8e3!important;font:800 9px Manrope,"Segoe UI",sans-serif}
 .mailbox-select.active .mailbox-code{border-color:#cbb077!important;background:#283649;color:#f1dba2!important}
 .mailbox-text{min-width:0;gap:0}.mailbox-text strong{overflow:hidden;color:#dce6ef!important;font:750 10px Manrope,"Segoe UI",sans-serif;letter-spacing:0;text-overflow:ellipsis;white-space:nowrap}
 .mailbox-text small{display:none}.mailbox-count{margin-left:auto;color:#e1c989;font:750 9px Manrope,"Segoe UI",sans-serif}
 .folder-strip{display:none!important}
 .list-caption{height:40px;min-height:40px;display:flex;align-items:center;padding:0 11px;background:#070e17!important;border-bottom:1px solid #25394e;color:#a3b5c6}
 .list-caption-left{display:flex;align-items:center;gap:6px;color:#9aadc0;font:800 8px Manrope,"Segoe UI",sans-serif;letter-spacing:.09em}
 .list-caption-left i{width:6px;height:6px;background:#d7ba7b;box-shadow:0 0 7px rgba(216,184,115,.3)}
 .list-caption-right{display:flex;align-items:center;gap:4px}.list-order{display:none}
 .filter-switch{display:flex;gap:3px;margin-left:0;padding:0;border:0}
 .filter-tab{height:26px;padding:0 9px;border:1px solid transparent;border-radius:7px;background:transparent;color:#8095a9;font:750 8px Manrope,"Segoe UI",sans-serif;letter-spacing:0}
 .filter-tab.active{border-color:#9d8559;background:#142437;color:#e6d29a}
 .density-toggle{height:26px;padding:0 7px;border:1px solid #31475d;border-radius:7px;background:#0b1623;color:#9fb1c1;font:750 7px Manrope,"Segoe UI",sans-serif}
 .thread-list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:0;padding:0 0 calc(14px + env(safe-area-inset-bottom));background:#050a11!important;scrollbar-color:#344b60 transparent}
 .thread-row{position:relative;display:grid;grid-template-columns:25px minmax(0,1fr) 28px;align-items:center;gap:4px;min-height:85px;padding:0 8px;border:0;border-bottom:1px solid rgba(104,132,157,.18);border-radius:0;background:#060c14}
 .thread-row:hover{background:linear-gradient(90deg,rgba(63,92,123,.15),rgba(8,15,24,.08))}
 .thread-row.is-selected{background:linear-gradient(90deg,rgba(50,79,110,.3),rgba(7,14,23,.95));box-shadow:inset 2px 0 #d4b878}
 .thread-select{grid-column:1;grid-row:1;display:flex;align-items:center;justify-content:center;width:24px;height:100%;margin:0;flex:none;background:transparent}
 .thread-select input{width:14px;height:14px;margin:0;accent-color:#d8bb7b}
 .thread{grid-column:2;grid-row:1;display:grid;grid-template-columns:39px minmax(0,1fr);align-items:center;gap:9px;min-width:0;min-height:82px;padding:9px 0;border:0;border-radius:0;background:transparent;text-align:left}
 .thread:hover,.thread.selected{border:0;background:transparent;box-shadow:none}
 .thread:after,.thread-signal,.thread-open{display:none!important}
 .thread-index{grid-column:1;grid-row:1;width:37px;height:37px;display:grid;place-items:center;align-self:start;margin:3px 0 0;padding:0;border:1px solid #405870;border-radius:50%;background:linear-gradient(145deg,#1d3045,#0b1521)!important;color:#d8e2ec!important;font:800 13px Manrope,"Segoe UI",sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
 .thread.unread .thread-index{border-color:#b89e68;background:linear-gradient(145deg,#354355,#101b29)!important;color:#f0dda9!important}
 .thread-main{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:3px;min-width:0;animation:none}
 .thread-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;margin:0}
 .thread-sender{min-width:0;overflow:hidden;color:#cbd7e2!important;font:700 11px/1.3 Manrope,"Segoe UI",sans-serif;text-overflow:ellipsis;white-space:nowrap}
 .thread.unread .thread-sender{color:#f0f4f7!important;font-weight:850}
 .thread-date{flex:none;color:#8398ac!important;font:650 8px Manrope,"Segoe UI",sans-serif;white-space:nowrap}
 .thread-subject{display:block;overflow:hidden;color:#dce6ef!important;font:750 11px/1.35 Manrope,"Segoe UI",sans-serif;letter-spacing:-.01em;text-overflow:ellipsis;white-space:nowrap}
 .thread.unread .thread-subject{color:#f2f5f8!important;font-weight:850}
 .thread-preview{display:block;overflow:hidden;color:#8599ad!important;font:500 9px/1.4 Manrope,"Segoe UI",sans-serif;text-overflow:ellipsis;white-space:nowrap}
 .thread-bottom{display:flex;align-items:center;gap:4px;min-height:13px;margin-top:1px;overflow:hidden}
 .thread-unread{padding:2px 5px;border:1px solid #496782;border-radius:99px;background:#132c42;color:#c4d9eb;font:750 7px Manrope,"Segoe UI",sans-serif;letter-spacing:0}
 .thread-tag{max-width:94px;overflow:hidden;padding:2px 5px;border:1px solid #30475c;border-radius:99px;background:#0b1622;color:#9dafbf;font:700 7px Manrope,"Segoe UI",sans-serif;letter-spacing:0;text-overflow:ellipsis;white-space:nowrap}
 .thread-tag.draft-tag{border-color:#9d8354;background:#24231e;color:#dfc98f}
 .thread-state-tag{width:15px;height:15px;min-width:15px;padding:0;display:inline-grid;place-items:center;border:1px solid #8d7953;border-radius:50%;background:#22241f;color:#e4cd93;font:750 8px Manrope,"Segoe UI",sans-serif}
 .thread-star{grid-column:3;grid-row:1;align-self:center;justify-self:center;width:27px;height:37px;padding:0;border:0;border-radius:7px;background:transparent;color:#687f95;font:21px/1 Arial,sans-serif;cursor:pointer}
 .thread-star:hover{background:rgba(216,184,115,.08);color:#e6cb88}
 .thread-star[aria-pressed="true"]{color:#e5c77e;text-shadow:0 0 10px rgba(222,193,126,.22)}
 .stream-empty{margin:12px;padding:25px 18px;border:1px solid #293f55;border-radius:11px;background:linear-gradient(145deg,#0c1724,#060d16);color:#91a5b7}
 .stream-empty-title{color:#e1eaf3}.stream-empty p{color:#889db1}
 .bulk-toolbar{padding:7px 9px}.bulk-actions{overflow-x:auto;flex-wrap:nowrap}
}
@media(max-width:380px){
 .command-bar{grid-template-columns:30px minmax(0,1fr) auto;gap:5px;padding:0 7px}
 .brand-emblem{width:31px;height:31px;flex-basis:31px}.brand-emblem .sonalit-sigil{width:30px;height:29px}
 .brand-name{font-size:9px;letter-spacing:.1em}.brand-meta{font-size:5px}
 .command-actions{gap:3px}.command-action{width:29px;min-width:29px;height:32px}.compose-primary{width:31px;min-width:31px;height:32px}
 .mailbox-select{gap:5px;padding:3px 6px}.mailbox-text strong{font-size:9px}
 .thread-row{grid-template-columns:22px minmax(0,1fr) 25px;padding:0 5px;gap:3px}
 .thread{grid-template-columns:34px minmax(0,1fr);gap:7px}
 .thread-index{width:33px;height:33px;font-size:12px}
 .thread-sender{font-size:10px}.thread-subject{font-size:10px}.thread-preview{font-size:8px}
 .thread-star{width:24px;font-size:19px}
 .list-caption-left{font-size:7px}.filter-tab{padding:0 7px;font-size:7px}.density-toggle{padding:0 5px;font-size:6px}
}
@media(prefers-reduced-motion:reduce){.nav-rail,.nav-backdrop,.thread,.mailbox-select{transition:none!important}}

</style></head>
<body><div class="app">
<header class="command-bar">
 <button type="button" class="mobile-nav-toggle" id="mobile-nav-toggle" aria-label="Open mailbox navigation" aria-controls="mobile-nav-drawer" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>
 <div class="brand-lockup"><div class="brand-emblem"><img class="sonalit-sigil" src="${BRAND_MARK}" alt="Sonalit chrome emblem"></div><div class="brand-copy"><div class="brand-name">SONALIT <span>/</span> MAIL</div><div class="brand-meta">OPERATIONS & SUPPORT</div></div></div>
 <div class="command-context"></div>
 <div class="command-actions">
  <label class="search-console" aria-label="Search conversations"><svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4.2 4.2"/></svg><input id="search" type="search" placeholder="Search all mail content…" autocomplete="off"></label>
  <button class="command-action search-help-trigger" id="search-help-toggle" type="button" title="Advanced search operators" aria-label="Advanced search operators" aria-expanded="false">?</button>
  <div class="search-help-panel" id="search-help-panel" hidden><strong>Search operators</strong><p><code>from:name@company.com</code> · <code>to:person@company.com</code></p><p><code>subject:"invoice status"</code> · <code>has:attachment</code></p><p><code>after:2026-01-01</code> · <code>before:2026-06-01</code></p><p><code>is:unread</code> · <code>is:read</code> · <code>label:Finance</code></p><small>Text search is provided by the mailbox. Structured operators filter the returned conversation pages; use Load more to continue through older results.</small></div>
  <button class="command-action palette-trigger" id="open-command-palette" type="button" title="Command palette · Ctrl/⌘ K" aria-label="Open command palette">⌘K</button>
  <span id="status" class="sr-only">SECURE SESSION</span>
  <button class="command-action" id="refresh" type="button" title="Refresh channel" aria-label="Refresh channel"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.9-3L3 11"/><path d="M3 5v6h6"/><path d="M4 13a8 8 0 0 0 14.9 3L21 13"/><path d="M21 19v-6h-6"/></svg></button>
  <button class="command-action notification-trigger" id="notification-settings" type="button" title="Notification settings" aria-label="Notification settings"><svg viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><span id="notification-unread" class="notification-unread" style="display:none">0</span></button>
  <button class="compose-primary" id="compose" type="button"><span class="plus">＋</span><span class="compose-label">Compose</span></button>
 </div>
</header>
<main class="console-grid" id="layout">
 <button type="button" class="nav-backdrop" id="nav-backdrop" aria-label="Close mailbox navigation"></button>
 <aside class="nav-rail" id="mobile-nav-drawer" aria-label="Mailbox navigation">
  <div class="rail-brand"><span class="rail-brand-title">Mailboxes</span><button type="button" class="rail-collapse" id="collapse-nav" aria-pressed="false" aria-label="Collapse navigation" title="Collapse navigation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button></div>
  <div class="rail-channels">
   <button type="button" class="rail-channel active" data-mailbox="ops" title="Operations · ops@sonalit.com" aria-label="Operations mailbox"><span class="channel-avatar">O</span><span class="channel-name">Operations</span><small>ops@sonalit.com</small><b class="channel-count" id="ops-count"></b></button>
   <button type="button" class="rail-channel" data-mailbox="support" title="Support · support@sonalit.com" aria-label="Support mailbox"><span class="channel-avatar">S</span><span class="channel-name">Support</span><small>support@sonalit.com</small><b class="channel-count" id="support-count"></b></button>
  </div>
  <div class="rail-divider"></div>
  <div class="rail-label">FOLDERS</div>
  <button type="button" class="rail-folder active" data-folder="inbox" title="Inbox"><svg viewBox="0 0 24 24"><path d="M3 5.5h18v13H3z"/><path d="M3 14h5l2 2h4l2-2h5"/></svg><span class="folder-name">Inbox</span><b class="folder-count" id="inbox-count"></b></button>
  <button type="button" class="rail-folder" data-folder="starred" title="Starred"><svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg><span class="folder-name">Starred</span></button>
  <button type="button" class="rail-folder" data-folder="flagged" title="Flagged"><svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4c5-4 9 4 14 0v11c-5 4-9-4-14 0"/></svg><span class="folder-name">Flagged</span></button>
  <button type="button" class="rail-folder" data-folder="pinned" title="Pinned"><svg viewBox="0 0 24 24"><path d="m16 3 5 5-3.5 1.5-3 3L16 17l-1 1-5-5-4-1 3-3z"/><path d="m9 15-5 6"/></svg><span class="folder-name">Pinned</span></button>
  <button type="button" class="rail-folder" data-folder="snoozed" title="Snoozed"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span class="folder-name">Snoozed</span></button>
  <button type="button" class="rail-folder" data-folder="sent" title="Sent"><svg viewBox="0 0 24 24"><path d="m3 11 18-8-7 18-3-7z"/><path d="m11 14 5-5"/></svg><span class="folder-name">Sent</span></button>
  <button type="button" class="rail-folder" data-folder="drafts" title="Drafts"><svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v5h4M8 12h8M8 16h8"/></svg><span class="folder-name">Drafts</span></button>
  <button type="button" class="rail-folder" data-folder="archive" title="Archive"><svg viewBox="0 0 24 24"><path d="M3 6h18v4H3z"/><path d="M5 10v9h14v-9"/><path d="M9 14h6"/></svg><span class="folder-name">Archive</span></button>
  <button type="button" class="rail-folder" data-folder="spam" title="Spam"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 8 8 8m0-8-8 8"/></svg><span class="folder-name">Spam</span></button>
  <button type="button" class="rail-folder" data-folder="trash" title="Trash"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5"/></svg><span class="folder-name">Trash</span></button>
  <div class="rail-divider label-rail-divider"></div><div class="rail-label">LABELS</div><div id="custom-labels" class="custom-labels"><span class="labels-none">No labels yet</span></div><button type="button" class="manage-labels-button" id="manage-labels">＋ Manage labels</button>
  <div class="rail-bottom"><i class="rail-access"></i><span>SECURE SESSION</span><strong>SONALIT MAIL</strong></div>
 </aside>
 <section class="message-workspace" aria-label="Message stream">
  <div class="workspace-heading"><div class="eyebrow">SONALIT MAIL <span class="eyebrow-separator">/</span> MAILBOX</div><div class="workspace-title-row"><div><h1 id="folder-title">INBOX</h1><div class="workspace-subtitle" id="list-meta">Operations · ops@sonalit.com</div></div><div class="workspace-stat"><span>CONVERSATIONS</span><strong id="thread-count">—</strong></div></div><span id="account-address" class="sr-only">ops@sonalit.com</span></div>
  <div class="mailbox-selector">
   <button class="mailbox-select active" type="button" data-mailbox="ops"><span class="mailbox-code">01</span><span class="mailbox-text"><strong>Operations</strong><small>ops@sonalit.com</small></span><b class="mailbox-count"></b></button>
   <button class="mailbox-select" type="button" data-mailbox="support"><span class="mailbox-code">02</span><span class="mailbox-text"><strong>Support</strong><small>support@sonalit.com</small></span><b class="mailbox-count"></b></button>
  </div>
  <nav class="folder-strip" aria-label="Mail folders">
   <button class="folder-disclosure" id="folder-disclosure" type="button" aria-expanded="false" aria-controls="folder-options" aria-label="Show mail folders. Current folder: Inbox.">
    <svg class="folder-disclosure-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h7l2 2H21v9.5H3z"/><path d="M3 10h18"/></svg>
    <span class="folder-disclosure-copy"><strong>Folders</strong><small>Choose a folder</small></span>
    <span class="folder-current" id="folder-current">Inbox</span>
    <svg class="folder-disclosure-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
   </button>
   <div class="folder-options" id="folder-options">
   <button class="folder-tab active" type="button" data-folder="inbox"><svg viewBox="0 0 24 24"><path d="M3 5.5h18v13H3z"/><path d="M3 14h5l2 2h4l2-2h5"/></svg>Inbox</button>
   <button class="folder-tab" type="button" data-folder="starred"><svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>Starred</button>
   <button class="folder-tab" type="button" data-folder="flagged"><svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4c5-4 9 4 14 0v11c-5 4-9-4-14 0"/></svg>Flagged</button>
   <button class="folder-tab" type="button" data-folder="pinned"><svg viewBox="0 0 24 24"><path d="m16 3 5 5-3.5 1.5-3 3L16 17l-1 1-5-5-4-1 3-3z"/><path d="m9 15-5 6"/></svg>Pinned</button>
   <button class="folder-tab" type="button" data-folder="snoozed"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Snoozed</button>
   <button class="folder-tab" type="button" data-folder="sent"><svg viewBox="0 0 24 24"><path d="m3 11 18-8-7 18-3-7z"/></svg>Sent</button><button class="folder-tab" type="button" data-folder="drafts"><svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5z"/><path d="M15 3v5h4M8 12h8M8 16h8"/></svg>Drafts</button>
   <button class="folder-tab" type="button" data-folder="archive"><svg viewBox="0 0 24 24"><path d="M3 6h18v4H3z"/><path d="M5 10v9h14v-9"/></svg>Archive</button>
   <button class="folder-tab" type="button" data-folder="spam"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 8 8 8m0-8-8 8"/></svg>Spam</button>
   <button class="folder-tab" type="button" data-folder="trash"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13"/></svg>Trash</button>
   <div id="mobile-custom-labels" class="mobile-custom-labels"></div><button type="button" id="mobile-manage-labels" class="mobile-manage-labels" aria-label="Manage labels">＋ Label</button>
   </div>
  </nav>
  <div class="list-caption"><div class="list-caption-left"><i></i><span>CONVERSATIONS</span></div><div class="list-caption-right"><span class="list-order">Latest first</span><div class="filter-switch"><button class="filter-tab active" type="button" data-filter="all">All</button><button class="filter-tab" type="button" data-filter="unread">Unread</button></div><button type="button" id="density-toggle" class="density-toggle" title="Switch to compact message spacing">ROOMY</button></div></div>
  <div class="bulk-toolbar" id="bulk-toolbar" hidden><label class="bulk-select-all"><input id="select-visible" type="checkbox"><span>Select visible</span></label><strong id="selected-count">0 selected</strong><div class="bulk-actions"><button type="button" data-bulk-action="mark-read">Mark read</button><button type="button" data-bulk-action="mark-unread">Mark unread</button><button type="button" data-bulk-action="archive">Archive</button><button type="button" data-bulk-action="spam">Spam</button><button type="button" data-bulk-action="trash">Trash</button><span class="bulk-action-divider"></span><button type="button" data-bulk-action="star">Star</button><button type="button" data-bulk-action="unstar">Unstar</button><button type="button" data-bulk-action="flag">Flag</button><button type="button" data-bulk-action="clear-flag">Clear flag</button><button type="button" data-bulk-action="pin">Pin</button><button type="button" data-bulk-action="unpin">Unpin</button><button type="button" data-bulk-action="snooze">Snooze until tomorrow</button><button type="button" data-bulk-action="unsnooze">Remove snooze</button><button type="button" data-bulk-action="labels">Labels…</button></div><button type="button" class="bulk-clear" id="clear-selection">Clear</button></div>
  <div class="thread-list" id="thread-list"><div class="list-loading"><span>Loading conversations…</span></div></div>
 </section>
 <div class="mail-splitter" id="mail-splitter" role="separator" aria-orientation="vertical" aria-label="Resize message list and reading pane" aria-valuemin="320" aria-valuemax="620" aria-valuenow="410" aria-valuetext="Message list width 410 pixels" tabindex="0"><span aria-hidden="true"></span></div>
 <section class="reader" id="reader" aria-label="Message reader">
  <div class="reader-empty">
   <div class="empty-content"><span class="reader-empty-icon" aria-hidden="true"><svg viewBox="0 0 48 40"><rect x="2" y="3" width="44" height="34" rx="7"></rect><path d="m4 7 20 16L44 7"></path></svg></span><div class="eyebrow">YOUR MAILBOX</div><h2>Select a conversation</h2><p>Choose a message from the list to read the full thread, reply or manage it.</p><div class="empty-shortcuts"><span><kbd>/</kbd> Search</span><span><kbd>C</kbd> Compose</span><span><kbd>J</kbd><kbd>K</kbd> Navigate</span></div></div>
  </div>
 </section>
</main></div>
<div class="modal-backdrop" id="compose-modal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="compose-heading"><div class="modal-head"><div><span class="eyebrow">MESSAGE</span><strong id="compose-heading">New message</strong></div><button class="command-action" id="close-compose" type="button" aria-label="Close compose">×</button></div><form class="compose" id="compose-form"><label class="compose-label">To<input id="compose-to" type="text" placeholder="To · email addresses, comma separated" required></label><label class="compose-label">Cc<input id="compose-cc" type="text" placeholder="Cc · optional"></label><label class="compose-label">Bcc<input id="compose-bcc" type="text" placeholder="Bcc · optional"></label><label class="compose-label">Attachments<input id="compose-attachments" type="file" multiple><small class="attachment-note" id="compose-attachment-meta">Up to 10 files · 18 MiB total</small></label><label class="compose-label">Subject<input id="compose-subject" type="text" placeholder="Message subject" required></label><label class="compose-label">Message<textarea id="compose-body" placeholder="Write your message…" required></textarea></label><div class="compose-foot"><span class="hint" id="compose-from">From: ops@sonalit.com</span><div class="compose-controls"><button class="compose-secondary" id="save-draft" type="button">Save draft</button><button class="compose-secondary" id="discard-draft" type="button" hidden>Discard</button><button class="send-btn" id="compose-send" type="submit"><span>Send message</span><b>↗</b></button></div></div></form></div></div>
<div class="modal-backdrop" id="notification-modal"><div class="modal notification-modal" role="dialog" aria-modal="true" aria-labelledby="notification-heading">
 <div class="modal-head"><div><span class="eyebrow">PREFERENCES</span><strong id="notification-heading">Notifications</strong></div><button class="command-action" id="close-notifications" type="button" aria-label="Close notification settings">×</button></div>
 <div class="notification-content">
  <div class="notification-intro"><span class="notification-orbit" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span><div><strong>Separate inbox alerts.</strong><p>Choose which inboxes can notify you, and whether alerts should make a sound.</p></div></div>
  <label class="notification-master"><span><strong>New mail notifications</strong><small>Enable device notifications for incoming messages.</small></span><input type="checkbox" id="notify-enabled"><i></i></label>
  <div class="notification-channel-row"><div class="notification-channel-copy"><span class="notification-channel-index">Operations inbox</span><strong>Three short pulses</strong><small>Distinct alert for new Operations mail</small></div><label class="notification-check" aria-label="Operations notifications"><input type="checkbox" id="notify-ops"><span></span></label><button class="tone-test" id="test-ops-tone" type="button">TEST TONE ↗</button></div>
  <div class="notification-channel-row"><div class="notification-channel-copy"><span class="notification-channel-index support-index">Support inbox</span><strong>Two-note chime</strong><small>Distinct alert for new Support mail</small></div><label class="notification-check" aria-label="Support notifications"><input type="checkbox" id="notify-support"><span></span></label><button class="tone-test" id="test-support-tone" type="button">TEST TONE ↗</button></div>
  <label class="notification-master sound-master"><span><strong>Notification sounds</strong><small>Use distinct sounds instead of silent alerts.</small></span><input type="checkbox" id="notify-sounds"><i></i></label>
  <div class="notification-status" id="notification-status">Notifications are off</div>
  <p class="notification-footnote">New-mail checks run every 45 seconds while Sonalit Mail is open and visible. Android notification permission and channel settings remain under your control. Background delivery while the app is closed requires Firebase Cloud Messaging setup.</p>
 </div>
</div></div>
<div class="modal-backdrop" id="command-modal"><div class="modal command-modal" role="dialog" aria-modal="true" aria-labelledby="command-heading">
 <div class="command-search-row"><span class="command-search-symbol">⌕</span><input id="command-search" type="search" placeholder="Search commands…" autocomplete="off" aria-label="Search mail commands"><kbd>ESC</kbd><button type="button" id="close-command-palette" aria-label="Close command palette">×</button></div>
 <div class="command-palette-heading"><span id="command-heading">Mail commands</span><small id="command-current-mailbox">Sonalit Mail</small></div>
 <div id="command-results" class="command-results" role="listbox" aria-label="Available mail commands"></div>
 <div class="command-palette-footer"><span>↑ ↓ Navigate</span><span>Enter Select</span><span>Esc Close</span></div>
</div></div>
<div class="modal-backdrop" id="labels-modal"><div class="modal labels-modal" role="dialog" aria-modal="true" aria-labelledby="labels-heading">
 <div class="modal-head"><div><span class="eyebrow">ORGANISE</span><strong id="labels-heading">Manage labels</strong></div><button class="command-action" id="close-labels" type="button" aria-label="Close label manager">×</button></div>
 <div class="labels-content">
  <div class="labels-modal-intro"><span class="labels-modal-icon">#</span><div><strong>Custom labels</strong><p id="labels-context">Create labels for this mailbox and use them to group conversations.</p></div></div>
  <div class="labels-section-heading"><span>Apply to this conversation</span><small>Multiple labels supported</small></div>
  <div class="labels-list" id="labels-list"></div>
  <div class="bulk-label-actions" id="bulk-label-actions" hidden><button id="bulk-label-add" type="button">ADD TO SELECTED</button><button id="bulk-label-remove" type="button">REMOVE FROM SELECTED</button></div>
  <button class="labels-save" id="save-thread-labels" type="button" hidden>Save labels</button>
  <div class="labels-create-divider"></div>
  <div class="labels-section-heading"><span>Create a label</span><small>Up to 100 per mailbox</small></div>
  <form id="create-label-form" class="labels-create-form">
   <label><span>Label name</span><input id="new-label-name" type="text" maxlength="64" autocomplete="off" placeholder="e.g. Urgent, Customer, Finance" required></label>
   <label class="labels-color-field"><span>Colour</span><input id="new-label-color" type="color" value="#EAA56B" aria-label="New label colour"></label>
   <button id="create-label" type="submit">Create label</button>
  </form>
  <p class="labels-modal-note">Labels are stored by Resend on the selected mailbox. Creating a label does not automatically apply it to existing conversations.</p>
 </div>
</div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div><script src="/app.js" defer></script>
</body></html>`

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" }
  });
}
function decodePart(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
async function verifyAccess(request, env = {}) {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(decodePart(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
    if (header.alg !== "RS256" || !header.kid) return false;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < now || (payload.nbf && payload.nbf > now + 30)) return false;
    if (payload.iss !== "https://" + ACCESS_TEAM) return false;
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    const expectedAudience = String(env.ACCESS_AUD || ACCESS_AUD);
    if (!aud.includes(expectedAudience) || String(payload.email || "").toLowerCase() !== ACCESS_EMAIL) return false;
    const keyResponse = await fetch("https://" + ACCESS_TEAM + "/cdn-cgi/access/certs", { cf: { cacheTtl: 300, cacheEverything: true } });
    if (!keyResponse.ok) return false;
    const keySet = await keyResponse.json();
    const jwk = (keySet.keys || []).find(k => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const verified = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decodePart(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    return verified ? { email: String(payload.email || "").toLowerCase(), subject: String(payload.sub || "") } : false;
  } catch (_) { return false; }
}
function inboxFor(value) {
  const inbox = INBOXES[String(value || "").toLowerCase()];
  return inbox || null;
}
async function resend(env, path, options) {
  if (!env.RESEND_API_KEY) throw new Error("Resend API key is not configured. Add RESEND_API_KEY as a Worker secret.");
  const headers = new Headers(options && options.headers ? options.headers : {});
  headers.set("authorization", "Bearer " + env.RESEND_API_KEY);
  if (options && options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch("https://api.resend.com" + path, {
    method: options && options.method ? options.method : "GET",
    headers,
    body: options && options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload.message || payload.error || (payload.name ? payload.name + ": " : "") + "Resend API returned " + response.status;
    throw new Error(detail);
  }
  return payload;
}
function dataOf(payload) { return payload && payload.data !== undefined ? payload.data : payload; }
function normaliseThreadState(row) {
  return {
    starred: Boolean(row && row.starred),
    starType: row && row.star_type || "yellow",
    flagStatus: row && row.flag_status || "none",
    flagDueAt: row && row.flag_due_at || null,
    pinned: Boolean(row && row.pinned),
    important: Boolean(row && row.important),
    snoozedUntil: row && row.snoozed_until && Date.parse(row.snoozed_until) > Date.now() ? row.snoozed_until : null,
    updatedAt: row && row.updated_at || null,
    createdAt: row && row.created_at || null
  };
}
async function getThreadState(env, ownerEmail, inboxKey, threadId) {
  if (!env.MAIL_DB) throw new Error("The Sonalit Mail metadata store is not configured.");
  const row = await env.MAIL_DB.prepare(
    "SELECT * FROM mail_thread_state WHERE owner_email=?1 AND provider='resend' AND inbox_key=?2 AND thread_id=?3"
  ).bind(ownerEmail, inboxKey, threadId).first();
  return normaliseThreadState(row);
}
async function getThreadStates(env, ownerEmail, inboxKey, threadIds) {
  if (!env.MAIL_DB) throw new Error("The Sonalit Mail metadata store is not configured.");
  const ids = [...new Set((threadIds || []).filter(validId))].slice(0, 100);
  if (!ids.length) return new Map();
  const placeholders = ids.map((_, index) => "?" + (index + 3)).join(",");
  const statement = "SELECT * FROM mail_thread_state WHERE owner_email=?1 AND provider='resend' AND inbox_key=?2 AND thread_id IN (" + placeholders + ")";
  const result = await env.MAIL_DB.prepare(statement).bind(ownerEmail, inboxKey, ...ids).all();
  return new Map((result.results || []).map(row => [row.thread_id, normaliseThreadState(row)]));
}

function validId(value) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || "")); }
function validateAttachments(input) {
  if (input === undefined) return undefined;
  if (!Array.isArray(input) || input.length > 10) return null;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  let total = 0;
  const result = [];
  for (const item of input) {
    const filename = String(item && item.filename || "").split(String.fromCharCode(13)).join("_").split(String.fromCharCode(10)).join("_").split(String.fromCharCode(34)).join("_").split(String.fromCharCode(92)).join("_").slice(0, 180);
    const content = String(item && item.content || "");
    const contentType = String(item && item.content_type || "application/octet-stream").split(String.fromCharCode(13)).join("").split(String.fromCharCode(10)).join("").slice(0, 120);
    if (!filename || !content || content.length % 4 !== 0) return null;
    for (const char of content) if (!alphabet.includes(char)) return null;
    total += Math.floor(content.length * 3 / 4);
    if (total > 18 * 1024 * 1024) return null;
    result.push({ filename: filename, content: content, content_type: contentType });
  }
  return result;
}
async function handleApi(request, env, url, identityEmail) {
  const method = request.method;
  if (url.pathname === "/api/health" && method === "GET") return json({ ok: true, configured: Boolean(env.RESEND_API_KEY), service: "sonalit-mail" });
  if (url.pathname === "/api/inboxes" && method === "GET") return json({ data: Object.entries(INBOXES).map(([key, v]) => ({ key, email: v.email, name: v.name })) });

  if (url.pathname === "/api/labels" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    if (!inbox) return json({ error: "Unknown inbox." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/labels");
    return json({ data: dataOf(result) || [] });
  }

  if (url.pathname === "/api/labels" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const name = String(body.name || "").trim();
    const color = String(body.color || "");
    if (!inbox || !name || name.length > 64 || !/^#[0-9a-f]{6}$/i.test(color)) return json({ error: "Provide a valid inbox, label name and #RRGGBB colour." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/labels", { method: "POST", body: { name: name, color: color.toUpperCase() } });
    return json(dataOf(result) || {});
  }

  if (url.pathname === "/api/thread-labels" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const labels = Array.isArray(body.labels) ? body.labels : null;
    if (!inbox || !validId(body.threadId) || !labels || labels.length > 10 || labels.some(id => !validId(id)) || new Set(labels).size !== labels.length) return json({ error: "Invalid conversation labels. Use up to 10 unique mailbox label IDs." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId + "/labels", { method: "PUT", body: { labels: labels } });
    return json({ data: dataOf(result) || [] });
  }

  if (url.pathname === "/api/bulk-labels" && method === "POST") {
    const body = await request.json();
    const inboxKey = String(body.inbox || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const threadIds = Array.isArray(body.threadIds) ? body.threadIds : [];
    const labelIds = Array.isArray(body.labelIds) ? body.labelIds : [];
    const action = body.action;
    if (!inbox || !["add", "remove"].includes(action) || threadIds.length < 1 || threadIds.length > 20 || threadIds.some(id => !validId(id)) || new Set(threadIds).size !== threadIds.length || labelIds.length < 1 || labelIds.length > 10 || labelIds.some(id => !validId(id)) || new Set(labelIds).size !== labelIds.length) {
      return json({ error: "Choose add or remove, 1–20 unique conversations and 1–10 unique labels from the same mailbox." }, 400);
    }
    if (!env.MAIL_DB) return json({ error: "Mail audit storage is not available." }, 503);
    const available = dataOf(await resend(env, "/inboxes/" + inbox.id + "/labels")) || [];
    const allowed = new Set((Array.isArray(available) ? available : []).map(label => String(label && label.id || "")));
    if (!labelIds.every(id => allowed.has(id))) return json({ error: "One or more labels do not belong to this mailbox." }, 400);
    const succeeded = [];
    const failed = [];
    for (let offset = 0; offset < threadIds.length; offset += 4) {
      const batch = threadIds.slice(offset, offset + 4);
      const results = await Promise.allSettled(batch.map(async threadId => {
        let finalLabels = [];
        if (action === "add") {
          const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + threadId + "/labels", { method: "POST", body: { labels: labelIds } });
          finalLabels = dataOf(result) || [];
        } else {
          for (const labelId of labelIds) {
            const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + threadId + "/labels/" + labelId, { method: "DELETE" });
            finalLabels = dataOf(result) || [];
          }
        }
        const now = new Date().toISOString();
        const audit = env.MAIL_DB.prepare(
          "INSERT INTO mail_audit_events (id,owner_email,actor_email,provider,inbox_key,entity_type,entity_id,action,detail_json,created_at) VALUES (?1,?2,?2,'resend',?3,'thread',?4,?5,?6,?7)"
        ).bind(crypto.randomUUID(), identityEmail, inboxKey, threadId, action === "add" ? "bulk_labels_added" : "bulk_labels_removed", JSON.stringify({ labelIds }), now);
        await audit.run();
        return { threadId, labels: Array.isArray(finalLabels) ? finalLabels : [] };
      }));
      results.forEach((result, index) => {
        if (result.status === "fulfilled") succeeded.push(result.value);
        else failed.push({ threadId: batch[index], error: String(result.reason && result.reason.message || "Label update failed").slice(0, 240) });
      });
    }
    return json({ total: threadIds.length, successCount: succeeded.length, succeeded, failed });
  }

  if (url.pathname === "/api/threads" && method === "GET") {
    const inboxKey = String(url.searchParams.get("inbox") || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    if (!inbox) return json({ error: "Unknown inbox." }, 400);
    const folder = url.searchParams.get("folder") || "inbox";
    const providerFolders = ["inbox", "archive", "spam", "sent", "trash"];
    const localFolders = ["starred", "flagged", "pinned", "snoozed"];
    if (!providerFolders.includes(folder) && !localFolders.includes(folder)) return json({ error: "Invalid folder." }, 400);
    const providerFolder = localFolders.includes(folder) ? "inbox" : folder;
    const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit") || 60)));
    const params = new URLSearchParams({ folders: providerFolder, limit: String(limit) });
    const read = url.searchParams.get("read");
    if (read === "true" || read === "false") params.set("read", read);
    const query = String(url.searchParams.get("query") || "").trim().slice(0, 256);
    const labelFilter = String(url.searchParams.get("labels") || "").trim();
    if (labelFilter && (labelFilter.split(",").length > 50 || labelFilter.split(",").some(id => !validId(id)))) return json({ error: "Invalid label filter." }, 400);
    if (labelFilter) params.set("labels", labelFilter);
    const after = url.searchParams.get("after");
    if (after && !validId(after)) return json({ error: "Invalid pagination cursor." }, 400);
    if (query) params.set("query", query);
    if (after) params.set("after", after);
    const endpoint = query ? "/inboxes/" + inbox.id + "/threads/search?" : "/inboxes/" + inbox.id + "/threads?";
    const result = await resend(env, endpoint + params.toString());
    const threads = dataOf(result) || [];
    const states = await getThreadStates(env, identityEmail, inboxKey, threads.map(item => item && item.id));
    const now = Date.now();
    const enriched = threads.map(thread => ({ ...thread, mail_state: states.get(thread.id) || normaliseThreadState(null) }));
    const filtered = enriched.filter(thread => {
      const state = thread.mail_state;
      const snoozed = state.snoozedUntil && Date.parse(state.snoozedUntil) > now;
      if (folder === "inbox") return !snoozed;
      if (folder === "snoozed") return Boolean(snoozed);
      if (folder === "starred") return state.starred;
      if (folder === "flagged") return state.flagStatus === "flagged";
      if (folder === "pinned") return state.pinned;
      return true;
    });
    return json({ data: filtered, has_more: result.has_more === true });
  }

  if (url.pathname === "/api/attachment" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    const threadId = url.searchParams.get("threadId");
    const emailId = url.searchParams.get("emailId");
    const attachmentId = url.searchParams.get("attachmentId");
    if (!inbox || !validId(threadId) || !validId(emailId) || !validId(attachmentId)) return json({ error: "Invalid attachment request." }, 400);
    const root = "/inboxes/" + inbox.id + "/threads/" + threadId;
    const references = dataOf(await resend(env, root + "/emails?limit=100")) || [];
    if (!references.some(item => item && item.id === emailId)) return json({ error: "Message not found in this conversation." }, 404);
    const detail = dataOf(await resend(env, root + "/emails/" + emailId)) || {};
    const sentFromMailbox = String(detail.from || "").toLowerCase().includes(String(inbox.email || "").toLowerCase());
    let attachment = null;
    if (sentFromMailbox) {
      attachment = dataOf(await resend(env, "/emails/" + emailId + "/attachments/" + attachmentId)) || null;
    } else {
      const received = dataOf(await resend(env, "/emails/receiving/" + emailId + "/attachments")) || [];
      attachment = received.find(item => item && item.id === attachmentId) || null;
    }
    if (!attachment || attachment.id !== attachmentId || !attachment.download_url) return json({ error: "Attachment is unavailable." }, 404);
    const target = new URL(attachment.download_url);
    if (target.protocol !== "https:" || target.hostname !== "cdn.resend.app") return json({ error: "Attachment download host rejected." }, 502);
    const downloaded = await fetch(target.toString(), { method: "GET", redirect: "error" });
    if (!downloaded.ok) return json({ error: "Attachment download failed." }, 502);
    const filename = String(attachment.filename || "attachment").split(String.fromCharCode(13)).join("_").split(String.fromCharCode(10)).join("_").split(String.fromCharCode(34)).join("_").split(String.fromCharCode(92)).join("_").slice(0, 180) || "attachment";
    let fallbackName = "";
    for (const char of filename) { const code = char.charCodeAt(0); fallbackName += code >= 32 && code <= 126 ? char : "_"; }
    const contentType = String(attachment.content_type || downloaded.headers.get("content-type") || "application/octet-stream").split(String.fromCharCode(13)).join("").split(String.fromCharCode(10)).join("").slice(0, 120);
    const headers = new Headers({ "content-type": contentType, "content-disposition": "attachment; filename=\"" + fallbackName + "\"", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    const lengthHeader = downloaded.headers.get("content-length");
    const length = Number(lengthHeader);
    if (lengthHeader && Number.isSafeInteger(length) && length >= 0) headers.set("content-length", String(length));
    return new Response(downloaded.body, { status: 200, headers: headers });
  }

  if (url.pathname === "/api/drafts" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    if (!inbox) return json({ error: "Unknown inbox." }, 400);
    const params = new URLSearchParams({ limit: "60" });
    const after = url.searchParams.get("after");
    if (after && !validId(after)) return json({ error: "Invalid draft cursor." }, 400);
    if (after) params.set("after", after);
    const result = await resend(env, "/inboxes/" + inbox.id + "/drafts?" + params.toString());
    return json({ data: dataOf(result) || [], has_more: result.has_more === true });
  }

  if (url.pathname === "/api/draft" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    const draftId = url.searchParams.get("id");
    if (!inbox || !validId(draftId)) return json({ error: "Invalid inbox or draft." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/drafts/" + draftId);
    return json(dataOf(result));
  }

  if (url.pathname === "/api/drafts" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const list = value => Array.isArray(value) ? value : [];
    const to = list(body.to).map(v => String(v).trim()).filter(Boolean);
    const cc = list(body.cc).map(v => String(v).trim()).filter(Boolean);
    const bcc = list(body.bcc).map(v => String(v).trim()).filter(Boolean);
    if (!inbox || to.length + cc.length + bcc.length > 50 || [...to, ...cc, ...bcc].some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) return json({ error: "Invalid draft recipients or inbox." }, 400);
    const attachments = validateAttachments(body.attachments);if (attachments === null) return json({ error: "Attachments must be valid files under the 18 MiB total limit." }, 400);
    const payload = { to: to, cc: cc, bcc: bcc };if (attachments && attachments.length) payload.attachments = attachments;
    if (body.subject !== undefined) payload.subject = String(body.subject).slice(0, 2000);
    if (body.text !== undefined) payload.text = String(body.text).slice(0, 100000);
    if (!to.length && !cc.length && !bcc.length && !String(payload.subject || "").trim() && !String(payload.text || "").trim()) return json({ error: "Add a recipient, subject or message before saving." }, 400);
    let result;
    if (body.draftId) {
      if (!validId(body.draftId)) return json({ error: "Invalid draft ID." }, 400);
      result = await resend(env, "/inboxes/" + inbox.id + "/drafts/" + body.draftId, { method: "PATCH", body: payload });
    } else {
      result = await resend(env, "/inboxes/" + inbox.id + "/drafts", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: payload });
    }
    const saved = dataOf(result) || {};
    return json({ id: saved.id || body.draftId || null, data: saved });
  }

  if (url.pathname === "/api/draft-delete" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    if (!inbox || !validId(body.draftId)) return json({ error: "Invalid inbox or draft." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/drafts/" + body.draftId, { method: "DELETE" });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/forward" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const list = value => Array.isArray(value) ? value : [];
    const to = list(body.to).map(v => String(v).trim()).filter(Boolean);
    const cc = list(body.cc).map(v => String(v).trim()).filter(Boolean);
    const bcc = list(body.bcc).map(v => String(v).trim()).filter(Boolean);
    if (!inbox || !validId(body.threadId) || !validId(body.emailId) || !to.length || to.length + cc.length + bcc.length > 50 || [...to, ...cc, ...bcc].some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) return json({ error: "Invalid forward recipients or message." }, 400);
    const attachments = validateAttachments(body.attachments);if (attachments === null) return json({ error: "Attachments must be valid files under the 18 MiB total limit." }, 400);
    const payload = { to: to, cc: cc, bcc: bcc, subject: String(body.subject || "").slice(0, 2000) };if (attachments && attachments.length) payload.attachments = attachments;
    if (body.text !== undefined) payload.text = String(body.text).slice(0, 100000);
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId + "/emails/" + body.emailId + "/forward", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: payload });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/thread" && method === "GET") {
    const inbox = inboxFor(url.searchParams.get("inbox"));
    const threadId = url.searchParams.get("id");
    if (!inbox || !validId(threadId)) return json({ error: "Invalid inbox or thread." }, 400);
    const root = "/inboxes/" + inbox.id + "/threads/" + threadId;
    const [threadResult, listResult] = await Promise.all([
      resend(env, root),
      resend(env, root + "/emails?limit=100")
    ]);
    const meta = dataOf(listResult) || [];
    const emails = await Promise.all(meta.map(async item => {
      const detail = await resend(env, root + "/emails/" + encodeURIComponent(item.id));
      return dataOf(detail);
    }));
    const mailState = await getThreadState(env, identityEmail, inbox.email === INBOXES.ops.email ? "ops" : "support", threadId);
    return json({ thread: dataOf(threadResult), emails: emails, mail_state: mailState });
  }

  if (url.pathname === "/api/bulk-action" && method === "POST") {
    const body = await request.json();
    const inboxKey = String(body.inbox || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const threadIds = Array.isArray(body.threadIds) ? body.threadIds : [];
    const metadataActions = ["star", "unstar", "flag", "clear-flag", "pin", "unpin", "snooze", "unsnooze"];
    const providerActions = ["mark-read", "mark-unread", "archive", "spam", "trash", "restore"];
    if (!inbox || ![...metadataActions, ...providerActions].includes(body.action) || threadIds.length < 1 || threadIds.length > 20 || threadIds.some(id => !validId(id)) || new Set(threadIds).size !== threadIds.length) {
      return json({ error: "Choose a valid action and 1–20 unique conversations from one mailbox." }, 400);
    }
    let snoozedUntil = null;
    if (body.action === "snooze") {
      const due = Date.parse(body.snoozedUntil || "");
      if (!Number.isFinite(due) || due <= Date.now()) return json({ error: "Choose a future snooze time." }, 400);
      snoozedUntil = new Date(due).toISOString();
    }
    if (metadataActions.includes(body.action) && !env.MAIL_DB) return json({ error: "Mail metadata storage is not available." }, 503);
    const patches = {
      "mark-read": { read: true },
      "mark-unread": { read: false },
      archive: { folder: "archive" },
      spam: { folder: "spam" },
      trash: { folder: "trash" },
      restore: { folder: "inbox" }
    };
    const succeeded = [];
    const failed = [];
    for (let offset = 0; offset < threadIds.length; offset += 4) {
      const batch = threadIds.slice(offset, offset + 4);
      const results = await Promise.allSettled(batch.map(async threadId => {
        if (metadataActions.includes(body.action)) {
          const current = await getThreadState(env, identityEmail, inboxKey, threadId);
          const next = { ...current };
          const changed = {};
          if (body.action === "star") { next.starred = true; changed.starred = true; }
          else if (body.action === "unstar") { next.starred = false; changed.starred = false; }
          else if (body.action === "flag") { next.flagStatus = "flagged"; changed.flagStatus = "flagged"; }
          else if (body.action === "clear-flag") { next.flagStatus = "none"; next.flagDueAt = null; changed.flagStatus = "none"; changed.flagDueAt = null; }
          else if (body.action === "pin") { next.pinned = true; changed.pinned = true; }
          else if (body.action === "unpin") { next.pinned = false; changed.pinned = false; }
          else if (body.action === "snooze") { next.snoozedUntil = snoozedUntil; changed.snoozedUntil = snoozedUntil; }
          else if (body.action === "unsnooze") { next.snoozedUntil = null; changed.snoozedUntil = null; }
          const now = new Date().toISOString();
          const row = env.MAIL_DB.prepare(
            "INSERT INTO mail_thread_state (owner_email,provider,inbox_key,thread_id,starred,star_type,flag_status,flag_due_at,pinned,important,snoozed_until,updated_at,created_at) VALUES (?1,'resend',?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12) ON CONFLICT(owner_email,provider,inbox_key,thread_id) DO UPDATE SET starred=excluded.starred,star_type=excluded.star_type,flag_status=excluded.flag_status,flag_due_at=excluded.flag_due_at,pinned=excluded.pinned,important=excluded.important,snoozed_until=excluded.snoozed_until,updated_at=excluded.updated_at"
          ).bind(identityEmail, inboxKey, threadId, next.starred ? 1 : 0, next.starType, next.flagStatus, next.flagDueAt, next.pinned ? 1 : 0, next.important ? 1 : 0, next.snoozedUntil, now, current.createdAt || now);
          const audit = env.MAIL_DB.prepare(
            "INSERT INTO mail_audit_events (id,owner_email,actor_email,provider,inbox_key,entity_type,entity_id,action,detail_json,created_at) VALUES (?1,?2,?2,'resend',?3,'thread',?4,'bulk_thread_state_updated',?5,?6)"
          ).bind(crypto.randomUUID(), identityEmail, inboxKey, threadId, JSON.stringify({ action: body.action, changed }), now);
          await env.MAIL_DB.batch([row, audit]);
        } else {
          await resend(env, "/inboxes/" + inbox.id + "/threads/" + threadId, { method: "PATCH", body: patches[body.action] });
        }
        return threadId;
      }));
      results.forEach((result, index) => {
        if (result.status === "fulfilled") succeeded.push(result.value);
        else failed.push({ threadId: batch[index], error: String(result.reason && result.reason.message || "Action failed").slice(0, 240) });
      });
    }
    return json({ total: threadIds.length, successCount: succeeded.length, succeeded, failed });
  }

  if (url.pathname === "/api/thread-action" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    if (!inbox || !validId(body.threadId)) return json({ error: "Invalid inbox or thread." }, 400);
    const patch = {};
    if (typeof body.read === "boolean") patch.read = body.read;
    if (["inbox", "archive", "spam", "trash"].includes(body.folder)) patch.folder = body.folder;
    if (!Object.keys(patch).length) return json({ error: "No valid thread action supplied." }, 400);
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId, { method: "PATCH", body: patch });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/thread-state" && method === "POST") {
    const body = await request.json();
    const inboxKey = String(body.inbox || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const threadId = String(body.threadId || "");
    if (!inbox || !validId(threadId)) return json({ error: "Invalid inbox or conversation." }, 400);
    if (!env.MAIL_DB) return json({ error: "Mail metadata storage is not available." }, 503);
    const current = await getThreadState(env, identityEmail, inboxKey, threadId);
    const next = { ...current };
    const changed = {};
    if (Object.prototype.hasOwnProperty.call(body, "starred")) {
      if (typeof body.starred !== "boolean") return json({ error: "Starred must be true or false." }, 400);
      next.starred = body.starred; changed.starred = body.starred;
    }
    if (Object.prototype.hasOwnProperty.call(body, "starType")) {
      if (!["yellow", "orange", "red", "purple", "blue", "green"].includes(body.starType)) return json({ error: "Invalid star type." }, 400);
      next.starType = body.starType; changed.starType = body.starType;
    }
    if (Object.prototype.hasOwnProperty.call(body, "flagStatus")) {
      if (!["none", "flagged", "completed"].includes(body.flagStatus)) return json({ error: "Invalid follow-up status." }, 400);
      next.flagStatus = body.flagStatus; changed.flagStatus = body.flagStatus;
    }
    if (Object.prototype.hasOwnProperty.call(body, "flagDueAt")) {
      if (body.flagDueAt === null || body.flagDueAt === "") next.flagDueAt = null;
      else {
        const due = Date.parse(body.flagDueAt);
        if (!Number.isFinite(due)) return json({ error: "Invalid follow-up date." }, 400);
        next.flagDueAt = new Date(due).toISOString();
      }
      changed.flagDueAt = next.flagDueAt;
    }
    if (Object.prototype.hasOwnProperty.call(body, "pinned")) {
      if (typeof body.pinned !== "boolean") return json({ error: "Pinned must be true or false." }, 400);
      next.pinned = body.pinned; changed.pinned = body.pinned;
    }
    if (Object.prototype.hasOwnProperty.call(body, "important")) {
      if (typeof body.important !== "boolean") return json({ error: "Important must be true or false." }, 400);
      next.important = body.important; changed.important = body.important;
    }
    if (Object.prototype.hasOwnProperty.call(body, "snoozedUntil")) {
      if (body.snoozedUntil === null || body.snoozedUntil === "") next.snoozedUntil = null;
      else {
        const due = Date.parse(body.snoozedUntil);
        if (!Number.isFinite(due) || due <= Date.now()) return json({ error: "Choose a future snooze time." }, 400);
        next.snoozedUntil = new Date(due).toISOString();
      }
      changed.snoozedUntil = next.snoozedUntil;
    }
    if (!Object.keys(changed).length) return json({ error: "No thread-state changes supplied." }, 400);
    const now = new Date().toISOString();
    const row = env.MAIL_DB.prepare(
      "INSERT INTO mail_thread_state (owner_email,provider,inbox_key,thread_id,starred,star_type,flag_status,flag_due_at,pinned,important,snoozed_until,updated_at,created_at) VALUES (?1,'resend',?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12) ON CONFLICT(owner_email,provider,inbox_key,thread_id) DO UPDATE SET starred=excluded.starred,star_type=excluded.star_type,flag_status=excluded.flag_status,flag_due_at=excluded.flag_due_at,pinned=excluded.pinned,important=excluded.important,snoozed_until=excluded.snoozed_until,updated_at=excluded.updated_at"
    ).bind(identityEmail, inboxKey, threadId, next.starred ? 1 : 0, next.starType, next.flagStatus, next.flagDueAt, next.pinned ? 1 : 0, next.important ? 1 : 0, next.snoozedUntil, now, current.createdAt || now);
    const audit = env.MAIL_DB.prepare(
      "INSERT INTO mail_audit_events (id,owner_email,actor_email,provider,inbox_key,entity_type,entity_id,action,detail_json,created_at) VALUES (?1,?2,?2,'resend',?3,'thread',?4,'thread_state_updated',?5,?6)"
    ).bind(crypto.randomUUID(), identityEmail, inboxKey, threadId, JSON.stringify(changed), now);
    await env.MAIL_DB.batch([row, audit]);
    return json({ data: { ...next, updatedAt: now, createdAt: current.createdAt || now } });
  }

  if (url.pathname === "/api/thread-notes" && method === "GET") {
    const inboxKey = String(url.searchParams.get("inbox") || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const threadId = String(url.searchParams.get("threadId") || "");
    if (!inbox || !validId(threadId)) return json({ error: "Invalid inbox or conversation." }, 400);
    if (!env.MAIL_DB) return json({ error: "Mail metadata storage is not available." }, 503);
    const result = await env.MAIL_DB.prepare(
      "SELECT id,author_email,body,created_at,edited_at FROM mail_internal_notes WHERE owner_email=?1 AND provider='resend' AND inbox_key=?2 AND thread_id=?3 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100"
    ).bind(identityEmail, inboxKey, threadId).all();
    return json({ data: result.results || [] });
  }

  if (url.pathname === "/api/thread-notes" && method === "POST") {
    const body = await request.json();
    const inboxKey = String(body.inbox || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const threadId = String(body.threadId || "");
    const noteBody = String(body.body || "").trim();
    if (!inbox || !validId(threadId) || !noteBody || noteBody.length > 10000) return json({ error: "A conversation and a note of up to 10,000 characters are required." }, 400);
    if (!env.MAIL_DB) return json({ error: "Mail metadata storage is not available." }, 503);
    const thread = dataOf(await resend(env, "/inboxes/" + inbox.id + "/threads/" + threadId));
    if (!thread || thread.id !== threadId) return json({ error: "Conversation not found in this inbox." }, 404);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const note = { id, author_email: identityEmail, body: noteBody, created_at: now, edited_at: null };
    const insert = env.MAIL_DB.prepare(
      "INSERT INTO mail_internal_notes (id,owner_email,provider,inbox_key,thread_id,author_email,body,created_at) VALUES (?1,?2,'resend',?3,?4,?2,?5,?6)"
    ).bind(id, identityEmail, inboxKey, threadId, noteBody, now);
    const audit = env.MAIL_DB.prepare(
      "INSERT INTO mail_audit_events (id,owner_email,actor_email,provider,inbox_key,entity_type,entity_id,action,detail_json,created_at) VALUES (?1,?2,?2,'resend',?3,'internal_note',?4,'internal_note_created',?5,?6)"
    ).bind(crypto.randomUUID(), identityEmail, inboxKey, id, JSON.stringify({threadId}), now);
    await env.MAIL_DB.batch([insert, audit]);
    return json({ data: note }, 201);
  }

  if (url.pathname === "/api/thread-note-delete" && method === "POST") {
    const body = await request.json();
    const inboxKey = String(body.inbox || "").toLowerCase();
    const inbox = inboxFor(inboxKey);
    const noteId = String(body.noteId || "");
    if (!inbox || !validId(noteId)) return json({ error: "Invalid inbox or note." }, 400);
    if (!env.MAIL_DB) return json({ error: "Mail metadata storage is not available." }, 503);
    const existing = await env.MAIL_DB.prepare(
      "SELECT id,thread_id FROM mail_internal_notes WHERE id=?1 AND owner_email=?2 AND provider='resend' AND inbox_key=?3 AND deleted_at IS NULL"
    ).bind(noteId, identityEmail, inboxKey).first();
    if (!existing) return json({ error: "Note not found." }, 404);
    const now = new Date().toISOString();
    const update = env.MAIL_DB.prepare(
      "UPDATE mail_internal_notes SET deleted_at=?1 WHERE id=?2 AND owner_email=?3 AND provider='resend' AND inbox_key=?4 AND deleted_at IS NULL"
    ).bind(now, noteId, identityEmail, inboxKey);
    const audit = env.MAIL_DB.prepare(
      "INSERT INTO mail_audit_events (id,owner_email,actor_email,provider,inbox_key,entity_type,entity_id,action,detail_json,created_at) VALUES (?1,?2,?2,'resend',?3,'internal_note',?4,'internal_note_deleted',?5,?6)"
    ).bind(crypto.randomUUID(), identityEmail, inboxKey, noteId, JSON.stringify({threadId:existing.thread_id}), now);
    await env.MAIL_DB.batch([update, audit]);
    return json({ deleted: true, id: noteId });
  }

  if (url.pathname === "/api/reply" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    if (!inbox || !validId(body.threadId) || !validId(body.emailId) || typeof body.text !== "string" || !body.text.trim() || body.text.length > 100000) {
      return json({ error: "Invalid reply payload." }, 400);
    }
    const result = await resend(env, "/inboxes/" + inbox.id + "/threads/" + body.threadId + "/emails/" + body.emailId + "/reply", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: { text: body.text, reply_all: body.replyAll === true }
    });
    return json(dataOf(result));
  }

  if (url.pathname === "/api/compose" && method === "POST") {
    const body = await request.json();
    const inbox = inboxFor(body.inbox);
    const list = value => Array.isArray(value) ? value : [];
    const to = list(body.to).map(v => String(v).trim()).filter(Boolean);
    const cc = list(body.cc).map(v => String(v).trim()).filter(Boolean);
    const bcc = list(body.bcc).map(v => String(v).trim()).filter(Boolean);
    if (!inbox || !to.length || to.length + cc.length + bcc.length > 50 || !body.subject || !String(body.subject).trim() || (body.text !== undefined && String(body.text).length > 100000)) return json({ error: "A recipient and subject are required." }, 400);
    if ([...to, ...cc, ...bcc].some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) return json({ error: "One or more recipient addresses are invalid." }, 400);
    const attachments = validateAttachments(body.attachments);if (attachments === null) return json({ error: "Attachments must be valid files under the 18 MiB total limit." }, 400);
    const payload = { to: to, cc: cc, bcc: bcc, subject: String(body.subject).slice(0, 2000), text: String(body.text || "").slice(0, 100000) };if (attachments && attachments.length) payload.attachments = attachments;
    let draftId = body.draftId;
    if (draftId) {
      if (!validId(draftId)) return json({ error: "Invalid draft ID." }, 400);
      await resend(env, "/inboxes/" + inbox.id + "/drafts/" + draftId, { method: "PATCH", body: payload });
    } else {
      const created = await resend(env, "/inboxes/" + inbox.id + "/drafts", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: payload });
      const draft = dataOf(created) || {};
      draftId = draft.id || created.id;
    }
    if (!validId(draftId)) throw new Error("Resend saved the message but did not return a valid draft ID.");
    try {
      const sent = await resend(env, "/inboxes/" + inbox.id + "/drafts/" + draftId + "/send", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: {} });
      return json({ sent: true, draftId: draftId, result: dataOf(sent) });
    } catch (error) {
      return json({ sent: false, draftId: draftId, error: "Draft saved but sending failed (draft ID " + draftId + "): " + error.message }, 502);
    }
  }
  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const appOrigin = String(env.APP_ORIGIN || APP_ORIGIN);
    if (url.origin !== appOrigin) return new Response("Not found", { status: 404 });
    const accessIdentity = await verifyAccess(request, env);
    if (!accessIdentity) return url.pathname.startsWith("/api/") ? json({ error: "Unauthorised. Sign in through Cloudflare Access." }, 401) : new Response("Unauthorised", { status: 401 });
    if (request.method !== "GET" && request.method !== "POST" && request.method !== "PATCH") return json({ error: "Method not allowed." }, 405);
    const origin = request.headers.get("origin");
    if (origin && origin !== appOrigin) return json({ error: "Cross-origin request denied." }, 403);
    try {
      if (url.pathname === "/app.js" && request.method === "GET") return new Response(APP_JS, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" } });
      if (url.pathname.startsWith("/api/")) return await handleApi(request, env, url, accessIdentity.email);
      if (url.pathname === "/" || url.pathname === "/index.html") {
        return new Response(HTML, { headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store, max-age=0",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
          "x-frame-options": "DENY",
          "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self'; frame-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"
        }});
      }
      return new Response("Not found", { status: 404 });
    } catch (error) {
      console.error(JSON.stringify({ service: "sonalit-mail", path: url.pathname, message: error && error.message ? error.message : "request_error" }));
      return json({ error: error && error.message ? error.message : "Unexpected server error." }, 502);
    }
  }
};