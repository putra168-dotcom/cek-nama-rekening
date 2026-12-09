export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method tidak diizinkan."
    });
  }

  const { bank_code, account_number } = req.body || {};

  if (!bank_code || !account_number) {
    return res.status(400).json({
      message: "Bank dan nomor rekening wajib diisi."
    });
  }

  const secret = process.env.FLIP_SECRET_KEY;

  if (!secret) {
    return res.status(500).json({
      message: "FLIP_SECRET_KEY belum dipasang di Vercel."
    });
  }

  const baseUrl =
    process.env.FLIP_BASE_URL || "https://bigflip.id/api";

  try {
    const auth = Buffer
      .from(`${secret}:`)
      .toString("base64");

    const response = await fetch(
      `${baseUrl}/v2/disbursement/bank-account-inquiry`,
      {
        method: "POST",
        headers: {
          "Authorization": `Basic ${auth}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          account_number: String(account_number).replace(/\s+/g, ""),
          bank_code: String(bank_code)
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        message:
          data.message ||
          data.error ||
          "Flip menolak permintaan.",
        detail: data
      });
    }

    return res.status(200).json({
      success: data.status === "SUCCESS",
      account_holder: data.account_holder || null,
      status: data.status || null
    });

  } catch (error) {
    return res.status(502).json({
      message: "Tidak dapat terhubung ke Flip."
    });
  }
}
