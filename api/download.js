export default async function handler(req, res) {
  const { id, title } = req.query;
  if (!id) return res.status(400).send('Video ID missing');

  const cleanId = id.trim();
  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  try {
    // YouTube Innertube Android VR Client (No Bot Block, Direct Audio Stream)
    const ytApiUrl = Buffer.from('aHR0cHM6Ly93d3cueW91dHViZS5jb20veW91dHViZWkvdjEvcGxheWVyP2tleT1BSXphU3lBT0ZfMlNrc25uOWhYOEJrc25uOWhYOEJrc25uOWhYOA==', 'base64').toString('utf8');
    const playerEndpoint = 'https://youtube.com';

    const ytRes = await fetch(playerEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'com.google.android.apps.youtube.vr.oculus/1.56.21 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
        'X-YouTube-Client-Name': '28',
        'X-YouTube-Client-Version': '1.56.21'
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'ANDROID_VR',
            clientVersion: '1.56.21',
            deviceMake: 'Oculus',
            deviceModel: 'Quest 3',
            androidSdkVersion: 32,
            osName: 'Android',
            osVersion: '12L',
            hl: 'en',
            gl: 'US'
          }
        },
        videoId: cleanId
      })
    });

    const data = await ytRes.json();
    const formats = data?.streamingData?.adaptiveFormats || [];
    
    // Sirf audio streams filter karein (mp4a / webm audio)
    const audioFormats = formats
      .filter(f => f.mimeType && f.mimeType.startsWith('audio/') && f.url)
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));

    if (!audioFormats.length) {
      return res.status(502).send('Audio stream nahi mila. Status: ' + (data?.playabilityStatus?.status || 'UNKNOWN'));
    }

    const bestAudioUrl = audioFormats[0].url;

    // Audio file fetch karke aapke exact title ke saath browser ko bhejna
    const audioRes = await fetch(bestAudioUrl, {
      headers: {
        'User-Agent': 'com.google.android.apps.youtube.vr.oculus/1.56.21 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip'
      }
    });

    if (!audioRes.ok) {
      return res.status(502).send('Stream download failed: ' + audioRes.status);
    }

    res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
    res.setHeader('Content-Type', 'audio/mpeg');
    if (audioRes.headers.get('content-length')) {
      res.setHeader('Content-Length', audioRes.headers.get('content-length'));
    }

    // Stream directly to user (fast download, no timeout)
    const reader = audioRes.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    res.end();

  } catch (err) {
    return res.status(500).send('Server Error: ' + err.message);
  }
}
