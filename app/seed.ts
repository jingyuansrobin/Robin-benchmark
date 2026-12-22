export const seed={release:'2026-12-16',checked:'',rows:`Claude Opus 5.6|5.754 89.5 85 90.9 82.4 80 max*
Gemini 4 Neon|2.870 79.5 81.4 91.8 82.8 82.6 xhigh
Claude Fable 5.2|10.377 80.2 87.1 93.5 78.4 82.9 xhigh
GPT-6.3 Astra|3.208 88.5 85.8 86.2 79.6 74.4 max
Claude Sonnet 5.6|3.169 89 85.8 81.6 71.2 75.5 max*
Claude Opus 5.5|6.994 79.9 84.5 85.7 76.8 72.8 max
Gemini 4 Carbon|4.310 83.5 81.6 90.5 84.8 71.8 high
Gemini Helium|1.094 75.4 75.1 88.5 79.2 72 xhigh
GPT-6.2 Sol|0.570 78.2 86.1 86.4 77.6 63.6 max
GPT-6.1 Terra|0.709 77.5 83.4 79.8 79.2 55.3 max
Gemini 4 Hydrogen|2.256 70.1 78.5 84.7 80.4 61.8 xhigh
Claude Sonnet 5.5|6.126 69.5 81.6 85.9 52 62.5 max
DeepSeek V4.1 Flash 1214|.161 68.3 73.6 77.9 76 45.8 max
Mistral 5 Flash (Preview)|.197 67.1 80 72.1 78 46.3 max
MiniMax M4|.585 60.9 78.4 86.1 74.8 50.9 max
Qwen4-Max|.747 47.9 79.5 85.7 80.4 46.6 xhigh
Muse Wonder 1.0|2.640 57.3 71.4 93.9 78 46.2 max
DeepSeek V4.1 Flash 1017|.211 65.4 79.1 80 75.2 38.8 max
Claude Haiku 5.5|1.367 69.9 80.3 86 44 47.9 max
Muse Ember 1.1|.039 57.9 70 89.4 76 40.1 max
Kimi K3.1 Pro|1.128 52.7 77 79.3 75.2 38.7 max
GLM-5.4|1.885 62.4 76.1 86.2 68 41.3 max
Muse Spark 1.3|1.708 64.6 75.5 76.7 75.6 47.9 max
Mistral 5 Nano (Preview)|.122 62.5 78.4 62.2 74.8 39.5 max
Grok 4.7|4.765 50 74.1 89.8 72.4 45.3 xhigh
MiMo V2.6 Pro|.191 41.7 74.3 86.4 67.2 36.4 high
Inkling 2 Small|.321 70.8 67.4 88.7 74 28.8 xhigh
MiniMax M3.1 Flash|.188 54 72.1 80.8 66 25.7 max
Ergo 1.0|.735 66.1 73.2 81.4 75.2 43.9 max
GLM-5.3 Flash|.189 64.9 72.9 73.7 72.4 20.7 max
GPT-6 Luna|.136 58.3 76.8 47.5 68.4 24.7 max
Qwen4-35B-A3B|.057 54.8 72.5 78 70.4 24.7 max
Mistral Large 4 1029|.652 56.7 80.2 81.8 72 24.7 high
Inkling 2 Mini|.170 48.1 75.5 69.6 66.4 18.9 xhigh
Nemotron 3.5 Super VL|.332 33.6 61.85 67.1 57.6 12 —
Nemotron 3.5 Super VL (NVFP4)|.194 17 55.85 69.4 58.8 11 —`.split('\n').map(l=>{let [name,s]=l.split('|'),a=s.split(' '),effort=a.pop()!;return {name,effort,cost:+a[0],scores:a.slice(1).map(Number)}})}
