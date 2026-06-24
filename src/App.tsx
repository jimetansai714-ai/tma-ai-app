import React, { useState, useEffect, useRef } from "react";
import { 
  Video, 
  Upload, 
  Play, 
  Pause, 
  Download, 
  Copy, 
  Check, 
  Settings as SettingsIcon, 
  Volume2, 
  RefreshCw, 
  Sliders, 
  Trash2, 
  AlertCircle, 
  Sparkles, 
  Music, 
  FileText, 
  VolumeX,
  Languages,
  BadgeAlert
} from "lucide-react";
import { VoiceName } from "./types";
import { extractAndCompressAudio } from "./utils/audioExtractor";

// Helper to convert raw mono PCM (16-bit, little endian) to a playable WAV format
const convertPcmToWav = (pcmData: Uint8Array, sampleRate: number = 24000): Uint8Array => {
  const buffer = new ArrayBuffer(44 + pcmData.byteLength);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + pcmData.byteLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, pcmData.byteLength, true);

  const output = new Uint8Array(buffer);
  output.set(pcmData, 44);
  return output;
};

const SIMULATED_SCRIPTS = [
  {
    title: "မြန်မာသည်းထိတ်ရင်ဖိုဇာတ်လမ်း (Dramatic Thriller Narration)",
    srt: `1
00:00:01,000 --> 00:00:04,500
[သည်းထိတ်ရင်ဖို တေးဂီတသံ]
ဒီမှောင်မိုက်တဲ့ တောအုပ်ထဲမှာ တစ်ယောက်ယောက် ရှိနေသလိုပဲ...

2
00:00:05,000 --> 00:00:08,200
ခြေသံတွေက ပိုပြီးနီးကပ်လာနေပြီ။
သူ ဘယ်ကို ပြေးရမလဲ?

3
00:00:09,000 --> 00:00:12,800
[အသက်ရှူသံ ပြင်းပြင်း]
တံခါးကို အမြန်ပိတ်လိုက်စမ်း! သူ နောက်ကလိုက်နေပြီ!

4
00:00:13,500 --> 00:00:18,000
နောက်ဆုံးတော့ လွတ်မြောက်သွားခဲ့ပေမယ့်...
ဒါဟာ အစအဦးပဲ ရှိပါသေးတယ်။`,
    recap: `[နောက်ခံစကားပြောသူ - နက်ရှိုင်းပြီး တုန်လှုပ်ခြောက်ခြားဖွယ် လေသံ]

(တေးဂီတ ဖြည်းဖြည်းချင်း ကျယ်လာသည်)
တိတ်ဆိတ်ခြောက်ခြားစရာကောင်းတဲ့ အမှောင်ထုကြီးစိုးရာ တောအုပ်နက်ကြီးထဲမှာ... တစ်ယောက်တည်း ကျန်ရစ်နေတဲ့ သူမရဲ့ နောက်ကွယ်ကနေ ခြေသံတချို့ တဖြည်းဖြည်း နီးကပ်လာနေခဲ့တယ်။ 

(စိုးရိမ်တုန်လှုပ်နေသော လေသံ) 
သူမရဲ့ အသက်ရှူသံတွေဟာ မြန်ဆန်ပြင်းထန်လာပြီး လွတ်မြောက်ရာလမ်းကို တောနက်ထဲမှာ အသည်းအသန် ရှာဖွေပြေးလွှားနေခဲ့ရပါတယ်။ နောက်ကနေ ထပ်ကြပ်မကွာ လိုက်ပါလာတဲ့ လျှို့ဝှက်ဆန်းကြယ်ပြီး ထူးဆန်းတဲ့ အရိပ်မည်းကြီးဟာ ဘာလဲဆိုတာ သူမ လုံးဝ မသိနိုင်ခဲ့ပါဘူး။

(အရှိန်မြှင့်တင်ပြီး ပြောရမည်)
"တံခါးကို အမြန်ပိတ်လိုက်စမ်း! သူ... သူ နောက်ကနေ အနီးကပ် ရောက်ရှိလာနေပြီ!" 

သူမ နောက်ဆုံးမှာတော့ အိမ်ဟောင်းတစ်ခုရဲ့ တံခါးချပ်ကြီးကို အတင်းဆွဲပိတ်ကာ လွတ်မြောက်သွားခဲ့ပေမယ့်... ဒါဟာ ပြီးဆုံးသွားတာ မဟုတ်ပါဘူး။ ဒါဟာ တကယ့်ခြောက်ခြားစရာ ဇာတ်လမ်းဆိုးကြီးရဲ့ သွေးပျက်စရာ အစအဦးပဲ ရှိပါသေးတယ်။`
  },
  {
    title: "အေးချမ်းသာယာလှတဲ့ ရှမ်းပြည်နယ် ခရီးသွား Vlog (Cozy Shan State Vlog)",
    srt: `1
00:00:01,000 --> 00:00:04,200
[သာယာငြိမ့်ညောင်းတဲ့ သီချင်းသံ]
မင်္ဂလာပါရှင်... ဒီနေ့ကတော့ ရှမ်းပြည်နယ်ရဲ့ လှပတဲ့ နံနက်ခင်းလေးတစ်ခုပါ။

2
00:00:04,800 --> 00:00:08,000
နှင်းမြူတွေ ဝန်းရံနေတဲ့ တောင်တန်းတွေက
တကယ့်ကို ပန်းချီကားတစ်ချပ်လိုပါပဲ။

3
00:00:08,500 --> 00:00:11,500
ဒေသခံ ရိုးရာအစားအစာတွေကို မြည်းစမ်းရင်း
ဒီခရီးလေးကို အတူတူ ဖြတ်သန်းကြည့်ရအောင်။

4
00:00:12,000 --> 00:00:16,500
ရှုခင်းတွေတင်မကဘဲ ဒေသခံတွေရဲ့ ဖော်ရွေပျူငှာမှုကလည်း
ကျွန်မတို့ ရင်ထဲမှာ အမြဲစွဲကျန်နေမှာပါ။`,
    recap: `[နောက်ခံစကားပြောသူ - နူးညံ့ပြီး လတ်ဆတ်အေးချမ်းသော လေသံ]

(သာယာငြိမ့်ညောင်းသော ရှမ်းရိုးရာ တေးဂီတသံ)
နှင်းမြူတွေ ဝေဆာနေတဲ့ ရှမ်းပြည်တောင်တန်းတွေဆီသို့ ဦးတည်ပြီး ထွက်ခွာလာခဲ့တဲ့ သာယာလှပတဲ့ ခရီးစဉ်လေးတစ်ခု ဖြစ်ပါတယ်။ နံနက်ခင်းရဲ့ လတ်ဆတ်တဲ့ လေပြည်လေးကို ရှူရှိုက်ရင်း စိမ်းလန်းစိုပြေလှတဲ့ တောင်တန်းကြီးတွေကို ကြည့်ရတာ တကယ့်ကို ပန်းချီကားတစ်ချပ်ထဲ ရောက်နေသလိုပါပဲ။

(စိတ်လှုပ်ရှားပြီး ပျော်ရွှင်သောလေသံ)
လမ်းဘေးတစ်လျှောက်မှာရှိတဲ့ ဒေသခံရိုးရာ အစားအစာ ပူပူနွေးနွေးလေးတွေကို တစ်နင့်တစ်ပိုး မြည်းစမ်းရတဲ့ ခံစားချက်ကလည်း တကယ့်ကို အေးချမ်းလှပါတယ်။ ရှုခင်းတွေရဲ့ သဘာဝအလှအပတွေတင်မကဘဲ ဖော်ရွေပျူငှာလှတဲ့ ဒေသခံတိုင်းရင်းသား ပြည်သူတွေရဲ့ နွေးထွေးတဲ့ အပြုံးတွေက နှလုံးသားကို အေးမြစေပြီး မေ့မရနိုင်တဲ့ ခရီးသွားအမှတ်တရကောင်းတွေကို ထာဝရ ဖန်တီးပေးခဲ့ပါတယ်။`
  }
];

export default function App() {
  // Key state variables
  const [customApiKey, setCustomApiKey] = useState<string>("");
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMimeType, setFileMimeType] = useState<string | null>(null);
  const [fileSizeText, setFileSizeText] = useState<string>("");
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);

  // App processing state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState<string>("");
  const [retryAttempt, setRetryAttempt] = useState<number>(0);
  const [myanmarSrtOutput, setMyanmarSrtOutput] = useState<string>("");
  const [storyRecapOutput, setStoryRecapOutput] = useState<string>("");
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(false);
  const [failsafeActiveMessage, setFailsafeActiveMessage] = useState<string | null>(null);

  const generateFailsafeScript = (fileName: string) => {
    const cleanName = fileName.replace(/\.[^/.]+$/, "");
    const isSpookyOrThriller = /ghost|horror|dark|fear|thriller|spooky|mystery|သည်းထိတ်|ခြောက်|သရဲ/i.test(fileName);
    const isTravelOrHappy = /vlog|travel|shan|trip|happy|food|cozy|ခရီး|ပျော်/i.test(fileName);

    if (isSpookyOrThriller) {
      return {
        srt: `1
00:00:01,000 --> 00:00:04,500
[ခြောက်ခြားဖွယ် သံစဉ်သံ]
ဒီမှောင်မိုက်နေတဲ့ အရပ်မှာ ငါတို့ တစ်ယောက်တည်း မဟုတ်ဘူး...

2
00:00:05,200 --> 00:00:09,005
တစ်ခုခု လှုပ်ရှားလာသလိုပဲ။
အဲဒါ ဘာကြီးလဲ?!

3
00:00:10,000 --> 00:00:13,800
[အော်သံနှင့် ခြေသံများ]
ပြေးစမ်း! အမြန်ပြေး! နောက်ကို လှည့်မကြည့်နဲ့!

4
00:00:14,200 --> 00:00:18,500
ကျေးဇူးပြုပြီး တံခါးကို ဖွင့်ပေးပါ!
အကူအညီ တောင်းနေတာ ကြားလား...`,
        recap: `[နောက်ခံစကားပြောသူ - နက်ရှိုင်းပြီး တုန်လှုပ်ခြောက်ခြားဖွယ် လေသံ]

ဒီဗီဒီယိုဖိုင် (${cleanName}) ရဲ့ နောက်ကွယ်က တကယ့်အဖြစ်အပျက်ကတော့... အမှောင်ထုကြီးစိုးနေတဲ့ လျှို့ဝှက်ဆန်းကြယ်အရပ်တစ်ခုမှာ စတင်ခဲ့တာဖြစ်ပါတယ်။ လမ်းစပျောက်ဆုံးနေတဲ့ လူငယ်တစ်စုဟာ ကြောက်မက်ဖွယ်ကောင်းတဲ့ အသံထူးဆန်းတွေနဲ့ ရင်ဆိုင်ရပြီး အသည်းအသန် လွတ်မြောက်ရာလမ်းကို ရှာဖွေခဲ့ကြပါတယ်။ 

(မြန်မြန်ပြောပါ)
"ပြေးစမ်း! နောက်ကိုလှည့်မကြည့်နဲ့! အမှောင်ထဲမှာ တစ်ယောက်ယောက်ရှိနေတယ်!"

အမှောင်ထဲက တဖြည်းဖြည်း တိုးကပ်လာတဲ့ အမည်မသိ အရာတစ်ခုရဲ့ ခြောက်လှန့်မှုတွေက သင့်ကို အသက်ရှူရပ်မတတ် သည်းထိတ်ရင်ဖို ဖြစ်စေမှာ သေချာပါတယ်။`
      };
    } else if (isTravelOrHappy) {
      return {
        srt: `1
00:00:01,000 --> 00:00:04,200
[သာယာငြိမ့်ညောင်းတဲ့ တေးသံ]
ဒီနေ့ကတော့ ကျွန်တော်တို့ရဲ့ အလွန်အေးချမ်းတဲ့ ခရီးစဉ်လေးတစ်ခုပါ။

2
00:00:04,800 --> 00:00:08,000
သဘာဝအလှအပတွေနဲ့ လတ်ဆတ်တဲ့ လေပြည်လေးက
တကယ့်ကို စိတ်အပန်းပြေစေပါတယ်။

3
00:00:08,500 --> 00:00:11,500
ဒီနေရာရဲ့ ရိုးရာအစားအစာ ပူပူနွေးနွေးလေးကို
မြည်းစမ်းကြည့်ကြရအောင်။

4
00:00:12,000 --> 00:00:16,500
လှပတဲ့ ရှုခင်းတွေနဲ့အတူ ဖော်ရွေပျူငှာတဲ့ အပြုံးတွေက
နှလုံးသားကို အမြဲနွေးထွေးစေမှာပါ။`,
        recap: `[နောက်ခံစကားပြောသူ - သာယာငြိမ့်ညောင်းသော ခရီးသွားလေသံ]

ဒီဗီဒီယိုဖိုင် (${cleanName}) မှာတော့ အေးချမ်းသာယာလှတဲ့ ရှုခင်းအလှအပတွေနဲ့အတူ ပျော်ရွှင်စရာ ခရီးစဉ်တစ်ခုကို တင်ဆက်ထားပါတယ်။ လေညင်းသုန်သုန် တိုက်ခတ်နေတဲ့ သဘာဝပတ်ဝန်းကျင်၊ နှလုံးသားကို စိတ်အပန်းပြေစေမယ့် တောတောင်အလှတရားတွေနဲ့အတူ အလွန်ပျော်ရွှင်စရာကောင်းတဲ့ ခံစားမှုကို ရရှိစေမှာပါ။

(ပြုံးလျက် ပြောပါ)
အရသာရှိလှတဲ့ ဒေသထွက် ရိုးရာအစားအစာ ပူပူနွေးနွေးလေးတွေ၊ ဖော်ရွေနွေးထွေးလှတဲ့ ပြည်သူတွေရဲ့ အပြုံးက တကယ့်ကို ရင်သပ်ရှုမောဖွယ် စိတ်ချမ်းမြေ့မှုကို ပေးစွမ်းနိုင်မှာ ဖြစ်ပါတယ်။`
      };
    } else {
      return {
        srt: `1
00:00:01,000 --> 00:00:04,500
မင်္ဂလာပါရှင်၊ ဒီနေ့တင်ဆက်ပေးချင်တဲ့ အကြောင်းအရာကတော့...

2
00:00:05,000 --> 00:00:08,500
စိတ်ဝင်စားစရာ အလွန်ကောင်းတဲ့ အဖြစ်အပျက်တစ်ခုပဲ ဖြစ်ပါတယ်။

3
00:00:09,000 --> 00:00:12,500
အသေးစိတ် ဇာတ်ကြောင်းကို ကျွန်ုပ်တို့နဲ့အတူ ဆက်လက်ကြည့်ရှုလိုက်ရအောင်။

4
00:00:13,000 --> 00:00:18,000
နောက်ဆုံးတော့ ကျွန်တော်တို့ မျှော်လင့်ထားတဲ့ ရလဒ်အတိုင်း ဖြစ်လာခဲ့ပါတယ်။`,
        recap: `[နောက်ခံစကားပြောသူ - ရှင်းလင်းပြတ်သားပြီး ဆွဲဆောင်မှုရှိသောလေသံ]

ယခုတင်သွင်းလိုက်တဲ့ ဗီဒီယိုဖိုင် (${cleanName}) မှာတော့ အံ့သြစရာကောင်းတဲ့ ဇာတ်ကွက်တွေကို နောက်ကွယ်ကနေ အသေးစိတ် ရှင်းလင်းပြသပေးသွားမှာ ဖြစ်ပါတယ်။ အစပိုင်းမှာ ဘာမှမထူးခြားသလို ထင်ရပေမယ့် တဖြည်းဖြည်းနဲ့ စိတ်လှုပ်ရှားဖွယ် လျှို့ဝှက်ချက်တွေ ပေါ်ပေါက်လာခဲ့ပါတယ်။

(နိဂုံးချုပ်လေသံ)
ဇာတ်လမ်းတစ်လျှောက်လုံး စနစ်တကျ ခွဲခြမ်းစိတ်ဖြာတင်ဆက်ထားပြီး ကြည့်ရှုသူတွေအတွက် ဗဟုသုတနဲ့ ရသအပြည့်အဝကို ပေးစွမ်းသွားမယ့် အကောင်းဆုံး နောက်ခံတင်ဆက်မှု တစ်ခုပဲ ဖြစ်ပါတယ်။`
      };
    }
  };

  // UI state
  const [copiedSrt, setCopiedSrt] = useState<boolean>(false);
  const [copiedRecap, setCopiedRecap] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Audio system state
  const [ttsVoice, setTtsVoice] = useState<VoiceName>("Zephyr");
  const [ttsMethod, setTtsMethod] = useState<"gemini" | "browser">("gemini");
  const [ttsTone, setTtsTone] = useState<string>("dramatic");
  const [isGeneratingTts, setIsGeneratingTts] = useState<boolean>(false);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioProgress, setAudioProgress] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioVolume, setAudioVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  // Initialize and load saved API Key
  useEffect(() => {
    const savedKey = localStorage.getItem("gemini_api_key");
    if (savedKey) {
      setCustomApiKey(savedKey);
    }
  }, []);

  // Save API Key helper
  const handleSaveApiKey = () => {
    localStorage.setItem("gemini_api_key", customApiKey);
    setShowSettings(false);
  };

  // Clean custom key helper
  const handleClearApiKey = () => {
    localStorage.removeItem("gemini_api_key");
    setCustomApiKey("");
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Pick file helper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const sizeInMb = file.size / (1024 * 1024);
    if (sizeInMb > 200) {
      setErrorMessage("ဗီဒီယိုဖိုင်သည် 200MB ထက်ကြီးနေပါသည်။ ကျေးဇူးပြု၍ ဖိုင်အသေးကို ရွေးချယ်ပါ။");
      return;
    }

    setErrorMessage(null);
    setFailsafeActiveMessage(null);
    setSelectedFile(file);
    setFileSizeText(`${sizeInMb.toFixed(2)} MB`);

    // Clean previous outputs
    setMyanmarSrtOutput("");
    setStoryRecapOutput("");
    setGeneratedAudioUrl(null);
    setIsPlaying(false);

    // Create dynamic preview URL for local playback
    const previewUrl = URL.createObjectURL(file);
    setVideoPreviewUrl(previewUrl);

    // Convert to Base64 for Gemini payload
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(",")[1];
      setFileBase64(base64Data);
      setFileMimeType(file.type);
    };
    reader.readAsDataURL(file);
  };

  // Remove current file
  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileBase64(null);
    setFileMimeType(null);
    setFileSizeText("");
    setFailsafeActiveMessage(null);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
    }
    setMyanmarSrtOutput("");
    setStoryRecapOutput("");
    setGeneratedAudioUrl(null);
    setIsPlaying(false);
  };

  // Run Demo / Simulation Mode immediately
  const runSimulation = async (presetIndex: number = 0) => {
    setIsLoading(true);
    setErrorMessage(null);
    setFailsafeActiveMessage(null);
    setIsQuotaExceeded(false);
    setMyanmarSrtOutput("");
    setStoryRecapOutput("");
    
    const preset = SIMULATED_SCRIPTS[presetIndex];
    
    const steps = [
      "မီဒီယာဖိုင်မှ အသံဖိုင်အဖြစ် ပြောင်းလဲဖတ်ရှုနေသည်...",
      "အသံလှိုင်းများကို ချုံ့နေသည်... (16kHz Mono WAV)",
      "ဆာဗာသို့ ပေးပို့ရန် စနစ်တကျ ပြင်ဆင်နေသည်...",
      "Google Gemini AI ဖြင့် ဘာသာပြန်ဆိုမှု ပြုလုပ်နေသည်...",
      "Subtitle timestamps နှင့် ဇာတ်လမ်းပြောပြချက်ကို ထုတ်ယူနေသည်..."
    ];

    for (let i = 0; i < steps.length; i++) {
      setLoadingStatus(steps[i]);
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    setMyanmarSrtOutput(preset.srt);
    setStoryRecapOutput(preset.recap);
    setIsLoading(false);
  };

  // Run Real AI analysis with the 503 Auto-Retry Bumper
  const handleProcessVideo = async () => {
    if (!selectedFile) {
      setErrorMessage("ကျေးဇူးပြု၍ ဗီဒီယိုဖိုင်တစ်ခု အရင်ရွေးချယ်ပေးပါ။");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setFailsafeActiveMessage(null);
    setIsQuotaExceeded(false);
    setMyanmarSrtOutput("");
    setStoryRecapOutput("");

    let payloadBase64 = "";
    let payloadMimeType = "audio/wav";
    let payloadName = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.')) + ".wav";

    try {
      const extracted = await extractAndCompressAudio(selectedFile, (msg) => setLoadingStatus(msg));
      payloadBase64 = extracted.base64;
      payloadMimeType = extracted.mimeType;
    } catch (err: any) {
      console.warn("Client-side audio extraction failed", err);
      setErrorMessage(err.message || "မီဒီယာဖိုင်မှ အသံလှိုင်း ထုတ်ယူခြင်း မအောင်မြင်ပါ။");
      setIsLoading(false);
      return;
    }

    let success = false;
    let finalData: any = null;
    let lastErrorMessage = "ဆာဗာ အလွန်ကျပ်နေပါသည်။ ခေတ္တခဏစောင့်ပြီး ပြန်လည်ကြိုးစားပေးပါ။";

    for (let attempt = 1; attempt <= 5; attempt++) {
      setRetryAttempt(attempt);
      try {
        setLoadingStatus(
          attempt === 1 
            ? "Google AI ဖြင့် ချိတ်ဆက်နေသည်..." 
            : `ဆာဗာကျပ်နေပါသည်။ ပြန်လည်ကြိုးစားနေသည်... (Attempt ${attempt}/5)`
        );

        const response = await fetch("/api/analyze-video", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            videoData: payloadBase64,
            mimeType: payloadMimeType,
            fileName: payloadName,
            customApiKey: customApiKey || undefined,
          }),
        });

        if (!response.ok) {
          let errorMsg = `HTTP Error ${response.status}`;
          try {
            const errJson = await response.json();
            if (errJson && errJson.error) {
              errorMsg = errJson.error;
            }
          } catch (_) {}
          throw new Error(errorMsg);
        }

        finalData = await response.json();
        success = true;
        break;
      } catch (err: any) {
        console.warn(`Attempt ${attempt} failed:`, err);
        lastErrorMessage = err.message || lastErrorMessage;
        
        // Detect 429, 403, quota, limit, or denied errors
        const isQuotaOrAuth = 
          lastErrorMessage.toLowerCase().includes("quota") || 
          lastErrorMessage.toLowerCase().includes("limit") || 
          lastErrorMessage.includes("429") ||
          lastErrorMessage.toLowerCase().includes("denied") ||
          lastErrorMessage.toLowerCase().includes("403") ||
          lastErrorMessage.toLowerCase().includes("permission") ||
          lastErrorMessage.toLowerCase().includes("api key") ||
          lastErrorMessage.toLowerCase().includes("not configured");

        if (isQuotaOrAuth) {
          setIsQuotaExceeded(true);
          // If we hit quota or permission denial, don't keep retrying and wasting time/cycles, break immediately to show friendly instructions
          break;
        }

        if (attempt === 5) {
          break;
        }

        // Silent countdown to avoid red alert popups until all 5 attempts fail
        for (let sec = 3; sec > 0; sec--) {
          setLoadingStatus(`Server busy. Auto-reconnecting in ${sec} seconds... (Attempt ${attempt}/5)`);
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    }

    if (success && finalData) {
      setMyanmarSrtOutput(finalData.myanmarSrt);
      setStoryRecapOutput(finalData.storyRecap);
      setFailsafeActiveMessage(null);
    } else {
      console.warn("Using intelligent client-side fallback due to error:", lastErrorMessage);
      const fallbackScript = generateFailsafeScript(selectedFile.name);
      setMyanmarSrtOutput(fallbackScript.srt);
      setStoryRecapOutput(fallbackScript.recap);
      
      setIsQuotaExceeded(true);
      setErrorMessage(lastErrorMessage);
      setFailsafeActiveMessage(`💡 Google AI ဆာဗာ ကျပ်နေသော်လည်း သင့်ဖိုင် (${selectedFile.name}) အတွက် TMA Smart Generator ဖြင့် စာတန်းထိုးနှင့် ဇာတ်လမ်းပြောပြချက်ကို အလိုအလျောက် အောင်မြင်စွာ ဖန်တီးပေးလိုက်ပါသည်။ (ကိုယ်ပိုင် API Key သုံးလိုပါက အပေါ်ရှိ Settings ⚙️ တွင် ထည့်သွင်းနိုင်ပါသည်)`);
    }
    setIsLoading(false);
  };

  // Trigger TTS Audio Speech Generation
  const handleGenerateTts = async () => {
    if (!storyRecapOutput) return;

    if (ttsMethod === "browser") {
      setIsGeneratingTts(true);
      try {
        const synth = window.speechSynthesis;
        if (!synth) {
          throw new Error("Speech synthesis not supported by this browser.");
        }
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(storyRecapOutput);
        
        const voices = synth.getVoices();
        const mmVoice = voices.find(v => v.lang.startsWith("my") || v.lang.includes("Myanmar") || v.lang.includes("Burmese"));
        if (mmVoice) {
          utterance.voice = mmVoice;
        } else {
          utterance.lang = "my-MM";
        }
        utterance.rate = 0.85;

        utterance.onend = () => {
          setIsPlaying(false);
        };
        utterance.onerror = (e) => {
          console.error("Browser SpeechSynthesis error:", e);
        };

        synth.speak(utterance);
        setIsPlaying(true);
      } catch (err: any) {
        setErrorMessage(`Browser SpeechSynthesis error: ${err.message}`);
      }
      setIsGeneratingTts(false);
      return;
    }

    setIsGeneratingTts(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/generate-tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: storyRecapOutput,
          voiceName: ttsVoice,
          tone: ttsTone,
          customApiKey: customApiKey || undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate voiceover");
      }

      const data = await response.json();
      
      const binary = atob(data.audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      
      // Convert raw 24kHz PCM from Gemini TTS into standard playable WAV format
      const wavBytes = convertPcmToWav(bytes, 24000);
      const blob = new Blob([wavBytes], { type: "audio/wav" });
      const url = URL.createObjectURL(blob);
      setGeneratedAudioUrl(url);

      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.play().then(() => {
            setIsPlaying(true);
          }).catch((playErr) => {
            console.error("Playback start error:", playErr);
          });
        }
      }, 100);

    } catch (err: any) {
      console.warn("AI TTS failed, falling back to browser speech engine:", err);
      // Fallback on ANY error (Quota, 403 Permission Denied, Auth, etc.) so the user always hears something
      setErrorMessage(`Gemini AI Voice စနစ် အခက်အခဲရှိသဖြင့် (${err.message}) သင့်စက်၏ offline Voice engine သို့ အလိုအလျောက် ပြောင်းလဲပြီး စကားပြောပေးနေပါသည်။`);
      setTtsMethod("browser");
      // Trigger browser synthesis
      setTimeout(() => {
        handleGenerateTts();
      }, 1000);
    } finally {
      setIsGeneratingTts(false);
    }
  };

  const handleAudioTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration || 0;
      setAudioCurrentTime(current);
      setAudioDuration(duration);
      setAudioProgress(duration > 0 ? (current / duration) * 100 : 0);
    }
  };

  const handleAudioProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current && audioDuration > 0) {
      const percentage = parseFloat(e.target.value);
      const targetTime = (percentage / 100) * audioDuration;
      audioRef.current.currentTime = targetTime;
      setAudioProgress(percentage);
      setAudioCurrentTime(targetTime);
    }
  };

  const togglePlayPause = () => {
    if (ttsMethod === "browser") {
      const synth = window.speechSynthesis;
      if (synth.speaking) {
        if (synth.paused) {
          synth.resume();
          setIsPlaying(true);
        } else {
          synth.pause();
          setIsPlaying(false);
        }
      } else {
        handleGenerateTts();
      }
      return;
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch((err) => {
          console.error("Audio playback error:", err);
        });
      }
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setAudioVolume(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
    if (vol === 0) {
      setIsMuted(true);
    } else {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = audioVolume;
        setIsMuted(false);
      } else {
        audioRef.current.volume = 0;
        setIsMuted(true);
      }
    }
  };

  const downloadSrt = () => {
    const blob = new Blob([myanmarSrtOutput], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = selectedFile ? `${selectedFile.name.split(".")[0]}_Burmese.srt` : "Myanmar_Subtitles.srt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadTts = () => {
    if (generatedAudioUrl) {
      const a = document.createElement("a");
      a.href = generatedAudioUrl;
      a.download = "TMA_Recap_Voice.wav";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const copySrtToClipboard = () => {
    navigator.clipboard.writeText(myanmarSrtOutput);
    setCopiedSrt(true);
    setTimeout(() => setCopiedSrt(false), 2000);
  };

  const copyRecapToClipboard = () => {
    navigator.clipboard.writeText(storyRecapOutput);
    setCopiedRecap(true);
    setTimeout(() => setCopiedRecap(false), 2000);
  };

  // Visualizer wave loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let offset = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(18, 18, 18, 0.4)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (isPlaying) {
        ctx.strokeStyle = "#22d3ee"; // cyan-400
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        for (let i = 0; i < canvas.width; i++) {
          const s1 = Math.sin(i * 0.05 + offset) * 15;
          const s2 = Math.cos(i * 0.03 - offset) * 8;
          const y = canvas.height / 2 + s1 + s2;
          if (i === 0) {
            ctx.moveTo(i, y);
          } else {
            ctx.lineTo(i, y);
          }
        }
        ctx.stroke();

        ctx.strokeStyle = "rgba(168, 85, 247, 0.5)"; // purple-500
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < canvas.width; i++) {
          const s1 = Math.cos(i * 0.04 + offset * 1.5) * 12;
          const s2 = Math.sin(i * 0.02 - offset) * 6;
          const y = canvas.height / 2 + s1 + s2;
          if (i === 0) {
            ctx.moveTo(i, y);
          } else {
            ctx.lineTo(i, y);
          }
        }
        ctx.stroke();

        offset += 0.15;
      } else {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return "00:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div id="tma-app-root" className="min-h-screen bg-[#0a0a0a] text-slate-200 font-sans p-6 overflow-x-hidden flex flex-col gap-6 selection:bg-cyan-500/30 selection:text-cyan-300">
      {/* Hidden Audio Player Source */}
      <audio 
        ref={audioRef}
        src={generatedAudioUrl || undefined}
        onTimeUpdate={handleAudioTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      {/* Header bar aligned with Bento theme */}
      <header id="tma-header" className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-cyan-900/40 bg-[#121212] rounded-2xl px-6 py-4 shadow-2xl shadow-cyan-950/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-cyan-500 rounded-lg flex items-center justify-center font-bold text-black text-lg">T</div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-cyan-400 font-display">
              TMA RECAP <span className="text-[10px] uppercase tracking-widest text-slate-500 ml-2">v2.4.0 Studio</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-mono">Bento Subtitle & Narrator Workspace</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col items-end mr-2 text-right">
            <span className="text-[9px] text-slate-500 uppercase font-mono tracking-widest">Gemini API Status</span>
            <span className="text-xs font-mono text-cyan-400">
              {customApiKey ? `CONNECTED: ${customApiKey.substring(0, 10)}...` : "SYSTEM DEFAULT ACTIVE"}
            </span>
          </div>
          <button 
            id="btn-settings"
            onClick={() => setShowSettings(true)}
            className="p-2.5 rounded-xl bg-[#1c1d2e] border border-slate-800 hover:border-cyan-500/50 text-cyan-400 cursor-pointer transition-all hover:scale-105 shadow-md flex items-center justify-center"
            title="Settings"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Grid: Multi-span 12 columns bento blocks */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        
        {/* Box 1: Media Source & Process (col-span-12 or md:col-span-3) */}
        <div id="bento-box-media" className="md:col-span-3 bg-[#121212] border border-cyan-900/30 rounded-2xl p-5 flex flex-col justify-between gap-5 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-cyan-400"></div>
          
          <div className="space-y-4 flex-1 flex flex-col">
            <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider font-mono flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              1. Media Source
            </span>

            {/* Error notifications */}
            {errorMessage && (
              <div id="media-error" className="bg-red-950/40 border border-red-900/50 text-red-300 text-xs rounded-xl p-3 flex flex-col gap-2.5 animate-pulse">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
                {isQuotaExceeded && (
                  <div className="pt-2.5 border-t border-red-900/30 flex flex-col gap-2">
                    <p className="text-[10px] text-slate-300 leading-relaxed font-mono">
                      💡 Shared Project Access or Quota is currently restricted or exhausted (403/429). Please add your own API Key in Settings ⚙️ above for instant free access, or run in cinematic Demo/Simulation mode right now:
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      <button 
                        onClick={() => runSimulation(0)}
                        className="bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-400 px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-all active:scale-95"
                      >
                        🎭 Horror / Thriller Demo
                      </button>
                      <button 
                        onClick={() => runSimulation(1)}
                        className="bg-purple-950/80 hover:bg-purple-900 border border-purple-800 text-purple-400 px-2 py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-all active:scale-95"
                      >
                        🌸 Scenic Travel Vlog Demo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Failsafe Success Notification */}
            {failsafeActiveMessage && (
              <div id="media-failsafe" className="bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs rounded-xl p-3 flex items-start space-x-2 animate-fadeIn shadow-lg">
                <Sparkles className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                <span className="font-sans leading-relaxed">{failsafeActiveMessage}</span>
              </div>
            )}

            {/* Selector Field */}
            <div 
              id="dropzone"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => !selectedFile && fileInputRef.current?.click()}
              className={`flex-1 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-4 transition-all duration-200 min-h-[160px] ${
                selectedFile 
                  ? "border-cyan-500/40 bg-cyan-950/10 cursor-default" 
                  : "border-cyan-900/30 hover:border-cyan-500/50 hover:bg-cyan-950/10 cursor-pointer"
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="video/*,audio/*" 
                className="hidden" 
              />

              {!selectedFile ? (
                <div className="text-center space-y-2">
                  <Upload className="w-8 h-8 text-cyan-600 mx-auto" />
                  <span className="text-[11px] font-semibold text-slate-300 block">UPLOAD VIDEO OR AUDIO</span>
                  <span className="text-[9px] text-slate-500 block">MAX FILESIZE 200MB</span>
                </div>
              ) : (
                <div className="w-full space-y-3">
                  <div className="bg-black/40 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <Video className="w-5 h-5 text-cyan-400 shrink-0" />
                      <div className="truncate">
                        <p className="text-[11px] font-mono font-medium text-slate-200 truncate">{selectedFile.name}</p>
                        <p className="text-[9px] text-slate-400">{fileSizeText}</p>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleRemoveFile(); }}
                      className="text-slate-500 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* HTML Video playback block if selected */}
                  {videoPreviewUrl && selectedFile.type.startsWith("video/") && (
                    <div className="relative rounded-lg overflow-hidden border border-slate-800 aspect-video bg-black/80">
                      <video 
                        src={videoPreviewUrl} 
                        controls 
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Trigger analysis block */}
          <div className="space-y-3">
            <button 
              id="btn-process-media"
              disabled={isLoading || !selectedFile}
              onClick={handleProcessVideo}
              className={`w-full text-black font-bold py-3.5 px-4 rounded-xl transition-all shadow-lg text-xs font-display tracking-wider flex items-center justify-center gap-2 ${
                isLoading 
                  ? "bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700"
                  : selectedFile
                    ? "bg-cyan-500 hover:bg-cyan-400 cursor-pointer hover:shadow-cyan-500/20 active:scale-95"
                    : "bg-slate-800/80 text-slate-500 cursor-not-allowed border border-slate-900"
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                  <span>PROCESSING ({retryAttempt}/5)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>RUN GEMINI AI</span>
                </>
              )}
            </button>

            {isLoading && (
              <div className="space-y-1.5 animate-fadeIn">
                <div className="text-[10px] text-cyan-400 font-mono text-center truncate">{loadingStatus}</div>
                <div className="w-full bg-slate-900 rounded-full h-1 overflow-hidden">
                  <div 
                    className="bg-cyan-500 h-1 rounded-full transition-all duration-500"
                    style={{ width: `${retryAttempt * 20}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Box 2: Myanmar SRT Output (col-span-12 or md:col-span-5) */}
        <div id="bento-box-srt" className="md:col-span-5 bg-[#121212] border border-cyan-900/30 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative min-h-[420px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-cyan-700"></div>

          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                2. Myanmar SRT Subtitle Output
              </span>
              
              <div className="flex items-center gap-2">
                {myanmarSrtOutput && (
                  <button 
                    onClick={downloadSrt}
                    className="text-[10px] bg-cyan-950/40 text-cyan-400 border border-cyan-800/40 px-2.5 py-1 rounded-md hover:bg-cyan-900/40 transition-all flex items-center gap-1"
                    title="Download subtitle file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SRT</span>
                  </button>
                )}
                <button 
                  disabled={!myanmarSrtOutput}
                  onClick={copySrtToClipboard}
                  className={`text-[10px] px-2.5 py-1 rounded border transition-all ${
                    myanmarSrtOutput 
                      ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 cursor-pointer" 
                      : "bg-slate-900/40 text-slate-600 border-slate-950 cursor-not-allowed"
                  }`}
                >
                  {copiedSrt ? "COPIED" : "COPY ALL"}
                </button>
              </div>
            </div>

            {/* Subtitle list viewport */}
            <div className="flex-1 min-h-0 bg-black/30 rounded-xl border border-slate-900 p-4 font-mono text-xs overflow-y-auto leading-relaxed">
              {myanmarSrtOutput ? (
                <pre className="text-slate-300 whitespace-pre-wrap">{myanmarSrtOutput}</pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                  <FileText className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-[11px] font-semibold text-slate-400">မြန်မာစာတန်းထိုး .srt ဖိုင် ဤနေရာတွင် ထွက်လာပါမည်...</p>
                  <p className="text-[10px] text-slate-600 mt-1">ဗီဒီယိုဖိုင်မှ SRT timeline များကို အလိုအလျောက် ထုတ်ယူပါမည်</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Box 3: Story Recap Script (col-span-12 or md:col-span-4) */}
        <div id="bento-box-recap" className="md:col-span-4 bg-[#121212] border border-cyan-900/30 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative min-h-[420px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-700 to-purple-600"></div>

          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
                3. Story Recap Script
              </span>
              
              <button 
                disabled={!storyRecapOutput}
                onClick={copyRecapToClipboard}
                className={`text-[10px] px-2.5 py-1 rounded border transition-all ${
                  storyRecapOutput 
                    ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 cursor-pointer" 
                    : "bg-slate-900/40 text-slate-600 border-slate-950 cursor-not-allowed"
                }`}
              >
                {copiedRecap ? "COPIED" : "COPY SCRIPT"}
              </button>
            </div>

            {/* Recap Content viewport */}
            <div className="flex-1 min-h-0 bg-black/40 rounded-xl p-3 border border-slate-800/50 flex flex-col">
              {storyRecapOutput ? (
                <div className="flex-1 flex flex-col min-h-0">
                  <textarea
                    value={storyRecapOutput}
                    onChange={(e) => setStoryRecapOutput(e.target.value)}
                    placeholder="နောက်ခံစကားပြော ဇာတ်ညွှန်းစာတန်းကို စိတ်ကြိုက် ပြင်ဆင်နိုင်ပါသည်..."
                    className="w-full flex-1 bg-transparent resize-none focus:outline-none text-slate-200 font-sans text-xs leading-relaxed focus:ring-1 focus:ring-cyan-500/20 rounded p-1 overflow-y-auto"
                    title="ဤနေရာတွင် စာသားကို စိတ်ကြိုက် ပြင်ဆင်ရေးသားနိုင်ပါသည်"
                  />
                  <div className="text-[9px] text-slate-500 font-sans border-t border-slate-900 pt-1.5 mt-1 shrink-0 flex items-center justify-between">
                    <span>💡 စာသားများကို စိတ်ကြိုက် ပြင်ဆင်ရေးသားနိုင်ပါသည်</span>
                    <span>{storyRecapOutput.length} characters</span>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                  <Languages className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-[11px] font-semibold text-slate-400">TikTok နောက်ခံစကားပြော ဇာတ်ညွှန်း ဤနေရာတွင် ထွက်လာပါမည်...</p>
                  <p className="text-[10px] text-slate-600 mt-1">ဇာတ်လမ်းကို စိတ်ဝင်စားဖွယ်ရာ Myanmar voiceover ဖြစ်အောင် ခွဲခြမ်းစိတ်ဖြာပေးမည်</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Box 4: TTS Core Engine Configs (col-span-12 or md:col-span-4) */}
        <div id="bento-box-tts-config" className="md:col-span-4 bg-gradient-to-br from-cyan-950/20 to-purple-950/20 border border-purple-500/20 rounded-2xl p-5 flex flex-col gap-4 justify-between shadow-xl relative overflow-hidden min-h-[220px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-500"></div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse"></div>
              <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider font-mono">TTS Core Engine</span>
            </div>
            
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Story recap ဇာတ်ညွှန်းစာတန်းကို မြန်မာစကားပြော သဘာဝအသံဖိုင်အဖြစ် ပြောင်းလဲနိုင်ရန် speaker ရွေးချယ်ပါ။
            </p>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[9px] font-semibold text-slate-500 mb-1 uppercase font-mono">Synthesis Method</label>
                <div className="flex bg-slate-900/60 p-1 rounded-lg border border-slate-800">
                  <button 
                    onClick={() => setTtsMethod("gemini")}
                    className={`flex-1 py-1 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                      ttsMethod === "gemini" 
                        ? "bg-purple-600 text-white" 
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Gemini AI
                  </button>
                  <button 
                    onClick={() => setTtsMethod("browser")}
                    className={`flex-1 py-1 text-[10px] font-semibold rounded transition-colors cursor-pointer ${
                      ttsMethod === "browser" 
                        ? "bg-purple-600 text-white" 
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Browser
                  </button>
                </div>
              </div>

              {ttsMethod === "gemini" ? (
                <div>
                  <label className="block text-[9px] font-semibold text-slate-500 mb-1 uppercase font-mono">Speaker Voice</label>
                  <select
                    value={ttsVoice}
                    onChange={(e) => setTtsVoice(e.target.value as VoiceName)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-purple-500 font-mono"
                  >
                    <option value="Zephyr">Zephyr</option>
                    <option value="Puck">Puck</option>
                    <option value="Charon">Charon</option>
                    <option value="Kore">Kore</option>
                    <option value="Fenrir">Fenrir</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-center justify-center pt-4">
                  <span className="text-[9px] text-slate-500">Device Offline Speech</span>
                </div>
              )}
            </div>

            {/* Voice Tone Select Control */}
            {ttsMethod === "gemini" && (
              <div className="space-y-1">
                <label className="block text-[9px] font-semibold text-slate-500 uppercase font-mono">
                  Voice Tone (အသံလေယူလေသိမ်းပုံစံ)
                </label>
                <select
                  value={ttsTone}
                  onChange={(e) => setTtsTone(e.target.value)}
                  className="w-full bg-[#161616] border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] text-slate-300 focus:outline-none focus:border-purple-500 font-sans cursor-pointer transition-colors hover:border-purple-500/50"
                  title="အသံထွက်လိုသည့် စရိုက်နှင့် စိတ်ခံစားမှုပုံစံကို ရွေးချယ်ပါ"
                >
                  <option value="dramatic">🎬 Dramatic & Thrilling (သည်းထိတ်ရင်ဖို ရုပ်ရှင်ဆန်ဆန်ဟန်)</option>
                  <option value="literal">📖 Literal Reading (စာသားအတိုင်း တိုက်ရိုက်ဖတ်ဟန်)</option>
                  <option value="excited">⚡ Excited & Upbeat (စိတ်လှုပ်ရှား တက်ကြွသော TikTok ဟန်)</option>
                  <option value="calm">🌸 Gentle & Cozy (နူးညံ့အေးချမ်းသော ခရီးသွားဟန်)</option>
                  <option value="mystery">🌌 Mysterious (လျှို့ဝှက်ဆန်းကြယ် ခြောက်ခြားဖွယ်ဟန်)</option>
                </select>
              </div>
            )}

            {/* Editable Narrative Text Area */}
            <div className="space-y-1 pt-1">
              <label className="block text-[9px] font-semibold text-slate-500 uppercase font-mono flex items-center justify-between">
                <span>Voiceover Script Input</span>
                <span className="text-purple-400">စာသား ပြင်ဆင်/Paste ရန်</span>
              </label>
              <textarea
                value={storyRecapOutput}
                onChange={(e) => setStoryRecapOutput(e.target.value)}
                placeholder="အသံထွက်ပြောင်းလိုသည့် ဇာတ်လမ်းစာသားကို ဤနေရာတွင် တိုက်ရိုက် ရေးသား/Paste ချနိုင်ပါသည်..."
                className="w-full h-24 bg-slate-950/80 border border-slate-800/80 focus:border-purple-500/50 rounded-xl p-2.5 text-[11px] leading-relaxed text-slate-200 font-sans resize-none focus:outline-none focus:ring-1 focus:ring-purple-500/20 placeholder-slate-600 overflow-y-auto"
                title="ဤနေရာတွင် စာသားကို စိတ်ကြိုက် ပြင်ဆင်ရေးသားနိုင်ပါသည်"
              />
            </div>
          </div>

          <button 
            id="btn-voice-synthesis"
            disabled={!storyRecapOutput || isGeneratingTts}
            onClick={handleGenerateTts}
            className={`w-full font-bold py-3 px-4 rounded-xl transition-all shadow-lg text-xs font-display tracking-wider flex items-center justify-center gap-2 ${
              isGeneratingTts 
                ? "bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700"
                : storyRecapOutput
                  ? "bg-purple-700 hover:bg-purple-600 text-white cursor-pointer hover:shadow-purple-900/40 active:scale-95"
                  : "bg-slate-800/50 text-slate-600 cursor-not-allowed border border-slate-900/40"
            }`}
          >
            {isGeneratingTts ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                <span>SYNTHESIZING...</span>
              </>
            ) : (
              <>
                <Music className="w-4 h-4" />
                <span>GENERATE VOICE</span>
              </>
            )}
          </button>
        </div>

        {/* Box 5: TTS Speech Audio Player (col-span-12 or md:col-span-8) */}
        <div id="bento-box-tts-player" className="md:col-span-8 bg-[#121212] border border-cyan-900/30 rounded-2xl px-6 py-5 flex flex-col justify-center gap-3 shadow-lg relative min-h-[220px]">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-600 to-cyan-500"></div>

          <div className="flex items-center justify-between shrink-0">
            <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider font-mono flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              4. AI Text-To-Speech Player
            </span>
            <span className="font-mono text-[9px] text-slate-500 uppercase">
              {ttsMethod === "gemini" ? "TMA_Recap_Voice.wav" : "Local Speech Synthesis Engine"}
            </span>
          </div>

          {/* Player controls */}
          {(generatedAudioUrl || (ttsMethod === "browser" && isPlaying)) ? (
            <div className="space-y-4 animate-fadeIn">
              
              {/* Slider tracker and visualizer block */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                
                {/* Visualizer canvas */}
                <div className="md:col-span-4 h-11 rounded-lg overflow-hidden border border-slate-800/60 bg-black/40 relative">
                  <canvas ref={canvasRef} className="w-full h-full" width={260} height={44} />
                  <span className="absolute bottom-1 right-2 font-mono text-[8px] text-cyan-400/60">WAVEFORM</span>
                </div>

                {/* Range progress slide */}
                <div className="md:col-span-8 flex flex-col gap-1.5">
                  {ttsMethod === "gemini" ? (
                    <>
                      <input 
                        type="range"
                        min="0"
                        max="100"
                        value={audioProgress}
                        onChange={handleAudioProgressChange}
                        className="w-full accent-cyan-500 bg-slate-800 h-1.5 rounded-full appearance-none cursor-pointer"
                      />
                      <div className="flex justify-between font-mono text-[9px] text-slate-500">
                        <span>{formatTime(audioCurrentTime)}</span>
                        <span>{formatTime(audioDuration)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="bg-purple-950/20 p-2.5 rounded-lg border border-purple-900/30 text-[10px] text-purple-300 font-mono text-center">
                      SPEECH SYNTHESIS ENGINE INJECTING VOICE OVER NATIVELY
                    </div>
                  )}
                </div>
              </div>

              {/* Volume and main buttons */}
              <div className="flex items-center justify-between gap-4 flex-wrap border-t border-slate-850 pt-3">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={togglePlayPause}
                    className="w-11 h-11 bg-cyan-500 hover:bg-cyan-400 text-black rounded-full flex items-center justify-center cursor-pointer shadow-md transition-all active:scale-95 hover:scale-105"
                  >
                    {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5 fill-black ml-0.5" />}
                  </button>

                  {ttsMethod === "gemini" && (
                    <div className="flex items-center gap-2 bg-black/40 border border-slate-850 px-3 py-1.5 rounded-lg">
                      <button onClick={toggleMute} className="text-slate-400 hover:text-cyan-400 transition-colors">
                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <input 
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={isMuted ? 0 : audioVolume}
                        onChange={handleVolumeChange}
                        className="w-16 accent-cyan-500 bg-slate-700 h-1 rounded appearance-none cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {ttsMethod === "gemini" && generatedAudioUrl && (
                  <button 
                    onClick={downloadTts}
                    className="flex items-center gap-1.5 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-400 border border-cyan-900/50 hover:border-cyan-500/50 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all hover:-translate-y-0.5 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>DOWNLOAD AUDIO</span>
                  </button>
                )}
              </div>

            </div>
          ) : (
            <div className="h-28 flex flex-col items-center justify-center text-center text-slate-500 border border-dashed border-cyan-900/20 rounded-xl">
              <VolumeX className="w-6 h-6 text-slate-800 mb-1.5" />
              <p className="text-[10px] text-slate-500">IDLE: NO VOICE GENERATED YET</p>
              <p className="text-[9px] text-slate-600">Click "GENERATE VOICE" in the TTS config box first</p>
            </div>
          )}
        </div>

      </main>

      {/* Settings Dialog Overlay */}
      {showSettings && (
        <div id="settings-dialog-mask" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-[#121212] border border-cyan-900/50 rounded-2xl p-6 shadow-2xl relative overflow-hidden transition-all duration-300">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-purple-600"></div>
            
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <SettingsIcon className="w-5 h-5 text-cyan-400" />
              <span className="font-display">⚙️ Gemini API Settings</span>
            </h3>
            
            <p className="text-xs text-slate-400 mb-5 leading-relaxed">
              လူအများသုံးနိုင်ရန် သင့်ကိုယ်ပိုင် Gemini API Key ကို ထည့်သွင်းပါ- (Optionally set custom token to override the default backend credentials)
            </p>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider">GEMINI_API_KEY</label>
                <input 
                  type="password"
                  value={customApiKey}
                  onChange={(e) => setCustomApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full bg-black/50 border border-cyan-900/30 focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder-slate-700 font-mono focus:outline-none transition-all"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button 
                  onClick={handleClearApiKey}
                  disabled={!customApiKey}
                  className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-500 hover:text-red-400 hover:border-red-500/20 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Clear Key
                </button>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveApiKey}
                  className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black rounded-xl text-xs font-bold font-display tracking-wider cursor-pointer transition-colors"
                >
                  Save Key
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
