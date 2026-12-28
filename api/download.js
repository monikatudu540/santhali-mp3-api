export default async function handler(req, res) {
  const { id, title } = req.query;
  if (!id) return res.status(400).send('Video ID missing');

  const cleanId = id.trim();
  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  try {
    // Aapke original working yt-api button page se asli MP3 link nikalna
    const btnBase = Buffer.from('aHR0cHM6Ly95dC1hcGkub3JnL2J1dHRvbi9tcDMv', 'base64').toString('utf8');
    const pageRes = await fetch(btnBase + encodeURIComponent(cleanId), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://yt-api.org'
      }
    });

    const html = await pageRes.text();

    // Button ke HTML se direct download link (href) extract karna
    const match = html.match(/href=["'](https?:\/\/[^"']+)["']/i);

    if (!match || !match[1]) {
      return res.status(502).send('Direct MP3 link extract nahi ho paya.');
    }

    const mp3DirectUrl = match[1].replace(/&amp;/g, '&');

    // Ab us MP3 file ko fetch karke aapke EXACT TITLE ke saath download karwana
    const fileRes = await fetch(mp3DirectUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': btnBase + encodeURIComponent(cleanId)
      }
    });

    if (!fileRes.ok) {
      return res.status(502).send('MP3 Server Error: ' + fileRes.status);
    }

    res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
    res.setHeader('Content-Type', 'audio/mpeg');

    const arrayBuffer = await fileRes.arrayBuffer();
    return res.send(Buffer.from(arrayBuffer));

  } catch (err) {
    return res.status(500).send('Server Error: ' + err.message);
  }
}
