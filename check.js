export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({message:"Method tidak diizinkan."});

  const { bank_code, account_number } = req.body || {};
  if (!bank_code || !account_number)
    return res.status(400).json({message:"Bank dan nomor rekening wajib diisi."});

  const secret = process.env.FLIP_SECRET_KEY;
  if (!secret)
    return res.status(500).json({message:"FLIP_SECRET_KEY belum diset di Vercel."});

  const base = process.env.FLIP_BASE_URL || "https://bigflip.id/api";
  const url = `${base}/v2/disbursement/bank-account-inquiry`;

  try {
    const auth = Buffer.from(`${secret}:`).toString("base64");
    const body = new URLSearchParams({
      account_number: String(account_number).replace(/\s+/g, ""),
      bank_code: String(bank_code)
    });

    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });

    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); } catch { data = { message: raw || "Respons Flip tidak valid." }; }

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        message: data.message || data.error || "Flip menolak permintaan.",
        detail: data
      });
    }

    const name =
      data.account_holder ||
      data.account_name ||
      data.data?.account_holder ||
      data.data?.account_name ||
      data.data?.accountName;

    return res.status(200).json({
      success: true,
      account_holder: name || null,
      raw: data
    });
  } catch (e) {
    return res.status(502).json({message:"Tidak dapat terhubung ke Flip."});
  }
}