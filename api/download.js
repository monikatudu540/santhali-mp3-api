export default async function handler(req, res) {
  const { id, title } = req.query;
  if (!id) return res.status(400).send('Video ID missing');

  const cleanId = id.trim();
  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  try {
    // Working Converter JSON Endpoint (No YouTube Cloud Block)
    const apiHost = Buffer.from('aHR0cHM6Ly95dC1hcGkub3JnL2FwaS9qc29uL21wMy8=', 'base64').toString('utf8');
    const apiRes = await fetch(apiHost + encodeURIComponent(cleanId), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://yt-api.org',
        'Origin': 'https://yt-api.org'
      }
    });

    const data = await apiRes.json();

    // JSON response me sabse best quality MP3 link dhundhna
    let mp3Link = null;
    if (data && data.vidInfo) {
      const keys = Object.keys(data.vidInfo);
      if (keys.length > 0 && data.vidInfo[keys[0]].dloadUrl) {
        mp3Link = data.vidInfo[keys[0]].dloadUrl;
      }
    } else if (data && data.dloadUrl) {
      mp3Link = data.dloadUrl;
    }

    if (!mp3Link) {
      return res.status(502).send('Converter Response: ' + JSON.stringify(data).substring(0, 200));
    }

    if (mp3Link.startsWith('//')) mp3Link = 'https:' + mp3Link;

    // MP3 file download karke aapke EXACT TITLE se rename karna
    const fileRes = await fetch(mp3Link, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://yt-api.org'
      }
    });

    if (!fileRes.ok) {
      return res.status(502).send('File Fetch Error: ' + fileRes.status);
    }

    res.setHeader('Content-Disposition', `attachment; filename="${cleanTitle}"`);
    res.setHeader('Content-Type', 'audio/mpeg');

    const reader = fileRes.body.getReader();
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
