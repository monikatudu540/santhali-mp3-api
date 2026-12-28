export default async function handler(req, res) {
  const { id, title } = req.query;
  if (!id) return res.status(400).send('Video ID missing');

  const cleanId = id.trim();
  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  // Multiple free Piped instances backup ke saath (taaki ek down ho to doosra chale)
  const instances = [
    'aHR0cHM6Ly9waXBlZGFwaS5rYXZpbi5yb2Nrcy9zdHJlYW1zLw==',
    'aHR0cHM6Ly9waXBlZGFwaS50b2t5by5rYXZpbi5yb2Nrcy9zdHJlYW1zLw==',
    'aHR0cHM6Ly9hcGkucGlwZWQueXQvZ2V0c3RyZWFtcy8='
  ];

  let audioUrl = null;

  for (const b64 of instances) {
    try {
      const apiBase = Buffer.from(b64, 'base64').toString('utf8');
      const r = await fetch(apiBase + encodeURIComponent(cleanId), {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      if (!r.ok) continue;
      const data = await r.json();
      if (data && data.audioStreams && data.audioStreams.length > 0) {
        // Sabse best bitrate wala audio stream chunein
        const sorted = data.audioStreams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
        audioUrl = sorted[0].url;
        break;
      }
    } catch (e) {
      continue;
    }
  }

  if (!audioUrl) {
    return res.status(502).send('Audio stream nahi mil paya, kripya thodi der baad try karein.');
  }

  try {
    const fileRes = await fetch(audioUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });

    if (!fileRes.ok) {
      return res.status(502).send('Stream fetch failed: ' + fileRes.status);
    }

    res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
    res.setHeader('Content-Type', 'audio/mpeg');

    const arrayBuffer = await fileRes.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).send('Download Error: ' + err.message);
  }
}
