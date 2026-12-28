export default async function handler(req, res) {
  const { fileUrl, title } = req.query;
  if (!fileUrl) return res.status(400).send('File URL missing');

  const cleanTitle = (title || 'Santhali_MP3_Song')
    .replace(/[^a-zA-Z0-9\s\-_]/g, '')
    .trim()
    .replace(/\s+/g, '_') + '.mp3';

  try {
    const fileRes = await fetch(decodeURIComponent(fileUrl));
    if (!fileRes.ok) return res.status(502).send('File fetch failed');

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
    return res.status(500).send('Error: ' + err.message);
  }
}

