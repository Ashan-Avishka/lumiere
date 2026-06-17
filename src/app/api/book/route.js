import { SquareClient, SquareEnvironment } from "square";
import { Resend } from "resend";
import { NextResponse } from "next/server";

const squareClient = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});

const resend = new Resend(process.env.RESEND_API_KEY);

function emailHtml({ name, email, phone, service, date, time, details, paymentId, hasPhoto }) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>New Booking — Lumiere</title></head>
<body style="margin:0;padding:0;background:#f4f6f8;-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:48px 16px;">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

  <!-- Gold top bar -->
  <tr><td style="background:#cba35c;height:3px;border-radius:3px 3px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>

  <!-- Body -->
  <tr><td style="background:#ffffff;padding:48px 48px 40px;">

    <!-- Brand -->
    <p style="margin:0 0 32px;font-size:10px;font-weight:700;letter-spacing:0.22em;color:#cba35c;text-transform:uppercase;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Lumiere Lighting Co.</p>

    <!-- Headline -->
    <h1 style="margin:0 0 8px;font-size:26px;font-weight:700;color:#1d1d1f;letter-spacing:-0.4px;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">New Consultation Booking</h1>
    <p style="margin:0 0 36px;font-size:13px;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Deposit confirmed &nbsp;·&nbsp; $50.00 CAD &nbsp;·&nbsp; <span style="font-family:monospace;font-size:11px;">${paymentId}</span>
    </p>

    <!-- Divider -->
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>

    <!-- Client -->
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Client</p>
    <p style="margin:0 0 4px;font-size:20px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${name}</p>
    <p style="margin:0 0 32px;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${email}${phone ? ` &nbsp;·&nbsp; ${phone}` : ""}</p>

    <!-- Divider -->
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>

    <!-- Service + Schedule -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      <tr>
        <td width="50%" style="vertical-align:top;padding-right:16px;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Service</p>
          <p style="margin:0;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${service || "Consultation"}</p>
        </td>
        <td width="50%" style="vertical-align:top;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Scheduled</p>
          <p style="margin:0 0 2px;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${date}</p>
          <p style="margin:0;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${time}</p>
        </td>
      </tr>
    </table>

    ${details ? `
    <!-- Divider -->
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>

    <!-- Project Details -->
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Project Details</p>
    <p style="margin:0 0 32px;font-size:14px;color:#374151;line-height:1.75;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${details}</p>
    ` : ""}

    ${hasPhoto ? `
    <!-- Photo note -->
    <p style="margin:0 0 32px;font-size:12px;color:#cba35c;font-weight:600;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">&#128247;&nbsp; A photo of the property is attached.</p>
    ` : ""}

    <!-- Divider -->
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>

    <!-- CTA -->
    <a href="mailto:${email}?subject=Re:%20Your%20Lumiere%20Booking"
       style="display:inline-block;background:#1d1d1f;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:50px;letter-spacing:0.04em;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Reply to ${name.split(" ")[0]} &nbsp;&rarr;
    </a>

  </td></tr>

  <!-- Footer -->
  <tr><td style="background:#f8f8f7;padding:20px 48px;border-radius:0 0 0 0;">
    <p style="margin:0;font-size:11px;color:#9ca3af;line-height:1.6;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Lumiere Lighting Co. &nbsp;·&nbsp; (647) 247-1008 &nbsp;·&nbsp; Minispotlights@gmail.com
    </p>
  </td></tr>

  <!-- Gold bottom bar -->
  <tr><td style="background:#cba35c;height:3px;border-radius:0 0 3px 3px;font-size:0;line-height:0;">&nbsp;</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export async function POST(request) {
  try {
    const fd = await request.formData();
    const name     = fd.get("name");
    const email    = fd.get("email");
    const phone    = fd.get("phone");
    const service  = fd.get("service");
    const date     = fd.get("date");
    const time     = fd.get("time");
    const details  = fd.get("details");
    const sourceId = fd.get("sourceId");
    const photo    = fd.get("photo");

    if (!name || !email || !date || !time || !sourceId) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const result = await squareClient.payments.create({
      sourceId,
      idempotencyKey: crypto.randomUUID(),
      amountMoney: { amount: BigInt(5000), currency: "CAD" },
      locationId: process.env.SQUARE_LOCATION_ID,
      note: `Consultation deposit — ${name} — ${date} at ${time}`,
    });

    const paymentId = result.payment.id;

    let attachments;
    if (photo && photo.size > 0) {
      const buffer = Buffer.from(await photo.arrayBuffer());
      attachments = [{ filename: photo.name || "photo.jpg", content: buffer }];
    }

    try {
      await resend.emails.send({
        from: "Lumiere Lighting <onboarding@resend.dev>",
        to: "ashanavishka81@gmail.com",
        replyTo: email,
        subject: `New Booking — ${name}`,
        attachments,
        html: emailHtml({ name, email, phone, service, date, time, details, paymentId, hasPhoto: !!attachments }),
      });
    } catch (emailErr) {
      console.error("Admin notification email failed (payment was successful):", emailErr);
    }

    return NextResponse.json({ success: true, paymentId });
  } catch (err) {
    console.error("Booking error:", err);
    return NextResponse.json(
      { error: "Payment failed. Please check your card details and try again." },
      { status: 500 }
    );
  }
}
