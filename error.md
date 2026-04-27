Console Error

[scan] Server error: "No items detected in image"

Source
src\app\scan\page.tsx (245:17) @ error

  243 |
  244 |       if (!response.ok) {
> 245 |         console.error('[scan] Server error:', result.error || result);
      |                 ^
  246 |         setCameraState('error');
  247 |         return;
  248 |       }
Call Stack
async reader.onload
src\app\scan\page.tsx (377:11)

#Browser log
[Fast Refresh] rebuilding
hot-reloader-client.js:68 [Fast Refresh] done in 370ms
api/scan/analyze-image:1  Failed to load resource: the server responded with a status of 400 (Bad Request)
intercept-console-error.js:56 [scan] Server error: No items detected in image

#Terminal Log
> my-app@0.1.0 dev
> next dev -p 3051

   ▲ Next.js 15.0.3
   - Local:        http://localhost:3051
   - Environments: .env.local

 ✓ Starting...
 ✓ Ready in 1366ms
 ○ Compiling / ...
 ✓ Compiled / in 1949ms (653 modules)
 GET / 200 in 2399ms
 ✓ Compiled /list in 471ms (358 modules)
 ✓ Compiled in 484ms (323 modules)
 GET /favicon.ico 200 in 1082ms
 GET /scan 200 in 1121ms
 GET /list 200 in 1123ms
 GET / 200 in 1127ms
 GET / 200 in 183ms
 GET /favicon.ico 200 in 6ms
 GET /scan 200 in 8ms
 ✓ Compiled /src/middleware in 240ms (152 modules)
 ✓ Compiled /api/scan/analyze-image in 470ms (813 modules)
[scan/analyze-image] Starting E2E pipeline...
[scan/analyze-image] Step 1: Gemini OCR extraction...
Gemini extraction failed (attempt 1/2): Error: [GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent: [503 Service Unavailable] This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.
    at async analyzeCartImage (src\lib\gemini.ts:130:21)
    at async POST (src\app\api\scan\analyze-image\route.ts:73:19)
    at async AppRouteRouteModule.do (webpack://next/dist/src/server/route-modules/app-route/module.ts:529:14)
    at async AppRouteRouteModule.handle (webpack://next/dist/src/server/route-modules/app-route/module.ts:658:30)
    at async doRender (node_modules\next\src\server\base-server.ts:2504:29)
    at async responseGenerator (node_modules\next\src\server\base-server.ts:3027:21)
    at async DevServer.renderToResponseWithComponentsImpl (node_modules\next\src\server\base-server.ts:3039:23)
    at async DevServer.renderPageComponent (node_modules\next\src\server\base-server.ts:3597:15)
    at async DevServer.renderToResponseImpl (node_modules\next\src\server\base-server.ts:3659:23)
    at async DevServer.pipeImpl (node_modules\next\src\server\base-server.ts:1698:20)
    at async NextNodeServer.handleCatchallRenderRequest (node_modules\next\src\server\next-server.ts:1034:6)
    at async DevServer.handleRequestImpl (node_modules\next\src\server\base-server.ts:1462:8)
    at async (node_modules\next\src\server\dev\next-dev-server.ts:514:13)
    at async Span.traceAsyncFn (node_modules\next\src\trace\trace.ts:143:13)
    at async DevServer.handleRequest (node_modules\next\src\server\dev\next-dev-server.ts:512:19)
    at async invokeRender (node_modules\next\src\server\lib\router-server.ts:284:10)
    at async handleRequest (node_modules\next\src\server\lib\router-server.ts:530:15)
    at async requestHandlerImpl (node_modules\next\src\server\lib\router-server.ts:576:6)
    at async Server.requestListener (node_modules\next\src\server\lib\start-server.ts:146:6)
  128 |   while (retries <= MAX_RETRIES) {
  129 |     try {
> 130 |       const result = await model.generateContent([imagePart, prompt]);
      |                     ^
  131 |       const text = result.response.text();
  132 |       console.log("Gemini extraction response (attempt", retries + 1, "):", text.substring(0, 200));
  133 | {
  status: 503,
  statusText: 'Service Unavailable',
  errorDetails: undefined
}
Gemini extraction failed (attempt 2/2): Error: [GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent: [503 Service Unavailable] This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.
    at async analyzeCartImage (src\lib\gemini.ts:130:21)
    at async POST (src\app\api\scan\analyze-image\route.ts:73:19)
    at async AppRouteRouteModule.do (webpack://next/dist/src/server/route-modules/app-route/module.ts:529:14)
    at async AppRouteRouteModule.handle (webpack://next/dist/src/server/route-modules/app-route/module.ts:658:30)
    at async doRender (node_modules\next\src\server\base-server.ts:2504:29)
    at async responseGenerator (node_modules\next\src\server\base-server.ts:3027:21)
    at async DevServer.renderToResponseWithComponentsImpl (node_modules\next\src\server\base-server.ts:3039:23)
    at async DevServer.renderPageComponent (node_modules\next\src\server\base-server.ts:3597:15)
    at async DevServer.renderToResponseImpl (node_modules\next\src\server\base-server.ts:3659:23)
    at async DevServer.pipeImpl (node_modules\next\src\server\base-server.ts:1698:20)
    at async NextNodeServer.handleCatchallRenderRequest (node_modules\next\src\server\next-server.ts:1034:6)
    at async DevServer.handleRequestImpl (node_modules\next\src\server\base-server.ts:1462:8)
    at async (node_modules\next\src\server\dev\next-dev-server.ts:514:13)
    at async Span.traceAsyncFn (node_modules\next\src\trace\trace.ts:143:13)
    at async DevServer.handleRequest (node_modules\next\src\server\dev\next-dev-server.ts:512:19)
    at async invokeRender (node_modules\next\src\server\lib\router-server.ts:284:10)
    at async handleRequest (node_modules\next\src\server\lib\router-server.ts:530:15)
    at async requestHandlerImpl (node_modules\next\src\server\lib\router-server.ts:576:6)
    at async Server.requestListener (node_modules\next\src\server\lib\start-server.ts:146:6)
  128 |   while (retries <= MAX_RETRIES) {
  129 |     try {
> 130 |       const result = await model.generateContent([imagePart, prompt]);
      |                     ^
  131 |       const text = result.response.text();
  132 |       console.log("Gemini extraction response (attempt", retries + 1, "):", text.substring(0, 200));
  133 | {
  status: 503,
  statusText: 'Service Unavailable',
  errorDetails: undefined
}
Gemini extraction failed after retries: Error: [GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent: [503 Service Unavailable] This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.
    at async analyzeCartImage (src\lib\gemini.ts:130:21)
    at async POST (src\app\api\scan\analyze-image\route.ts:73:19)
    at async AppRouteRouteModule.do (webpack://next/dist/src/server/route-modules/app-route/module.ts:529:14)
    at async AppRouteRouteModule.handle (webpack://next/dist/src/server/route-modules/app-route/module.ts:658:30)
    at async doRender (node_modules\next\src\server\base-server.ts:2504:29)
    at async responseGenerator (node_modules\next\src\server\base-server.ts:3027:21)
    at async DevServer.renderToResponseWithComponentsImpl (node_modules\next\src\server\base-server.ts:3039:23)
    at async DevServer.renderPageComponent (node_modules\next\src\server\base-server.ts:3597:15)
    at async DevServer.renderToResponseImpl (node_modules\next\src\server\base-server.ts:3659:23)
    at async DevServer.pipeImpl (node_modules\next\src\server\base-server.ts:1698:20)
    at async NextNodeServer.handleCatchallRenderRequest (node_modules\next\src\server\next-server.ts:1034:6)
    at async DevServer.handleRequestImpl (node_modules\next\src\server\base-server.ts:1462:8)
    at async (node_modules\next\src\server\dev\next-dev-server.ts:514:13)
    at async Span.traceAsyncFn (node_modules\next\src\trace\trace.ts:143:13)
    at async DevServer.handleRequest (node_modules\next\src\server\dev\next-dev-server.ts:512:19)
    at async invokeRender (node_modules\next\src\server\lib\router-server.ts:284:10)
    at async handleRequest (node_modules\next\src\server\lib\router-server.ts:530:15)
    at async requestHandlerImpl (node_modules\next\src\server\lib\router-server.ts:576:6)
    at async Server.requestListener (node_modules\next\src\server\lib\start-server.ts:146:6)
  128 |   while (retries <= MAX_RETRIES) {
  129 |     try {
> 130 |       const result = await model.generateContent([imagePart, prompt]);
      |                     ^
  131 |       const text = result.response.text();
  132 |       console.log("Gemini extraction response (attempt", retries + 1, "):", text.substring(0, 200));
  133 | {
  status: 503,
  statusText: 'Service Unavailable',
  errorDetails: undefined
}
 POST /api/scan/analyze-image 400 in 14735ms
 ✓ Compiled in 203ms (324 modules)