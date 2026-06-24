import { SquareClient, SquareEnvironment } from "square";
import { Resend } from "resend";
import { NextResponse } from "next/server";

const squareClient = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});

const resend = new Resend(process.env.RESEND_API_KEY);

// ─── Email templates ──────────────────────────────────────────────────────────

function baseEmailWrapper(content) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lumiere Lighting Co.</title></head>
<body style="margin:0;padding:0;background:#f4f6f8;-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:48px 16px;">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
  <tr><td style="background:#cba35c;height:3px;border-radius:3px 3px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="background:#ffffff;padding:48px 48px 40px;">
    <p style="margin:0 0 32px;font-size:10px;font-weight:700;letter-spacing:0.22em;color:#cba35c;text-transform:uppercase;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Lumiere Lighting Co.</p>
    ${content}
  </td></tr>
  <tr><td style="background:#f8f8f7;padding:20px 48px;">
    <p style="margin:0;font-size:11px;color:#9ca3af;line-height:1.6;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Lumiere Lighting Co. &nbsp;·&nbsp; (647) 247-1008 &nbsp;·&nbsp; Minispotlights@gmail.com
    </p>
  </td></tr>
  <tr><td style="background:#cba35c;height:3px;border-radius:0 0 3px 3px;font-size:0;line-height:0;">&nbsp;</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function inquiryEmailHtml({ name, email, phone, service, date, time, details }) {
  return baseEmailWrapper(`
    <h1 style="margin:0 0 8px;font-size:26px;font-weight:700;color:#1d1d1f;letter-spacing:-0.4px;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">New Consultation Inquiry</h1>
    <p style="margin:0 0 36px;font-size:13px;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">No payment — inquiry only</p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Client</p>
    <p style="margin:0 0 4px;font-size:20px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${name}</p>
    <p style="margin:0 0 32px;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${email}${phone ? ` &nbsp;·&nbsp; ${phone}` : ""}</p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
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
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Project Details</p>
    <p style="margin:0 0 32px;font-size:14px;color:#374151;line-height:1.75;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${details}</p>
    ` : ""}
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <a href="mailto:${email}?subject=Re:%20Your%20Lumiere%20Inquiry"
       style="display:inline-block;background:#1d1d1f;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:50px;letter-spacing:0.04em;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Reply to ${name.split(" ")[0]} &nbsp;&rarr;
    </a>
  `);
}

function orderCardEmailHtml({ name, email, phone, amount, date, time, details, paymentId }) {
  return baseEmailWrapper(`
    <h1 style="margin:0 0 8px;font-size:26px;font-weight:700;color:#1d1d1f;letter-spacing:-0.4px;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">New Order — Payment Received</h1>
    <p style="margin:0 0 36px;font-size:13px;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Paid in full &nbsp;·&nbsp; $${parseFloat(amount).toLocaleString()} CAD &nbsp;·&nbsp; <span style="font-family:monospace;font-size:11px;">${paymentId}</span>
    </p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Client</p>
    <p style="margin:0 0 4px;font-size:20px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${name}</p>
    <p style="margin:0 0 32px;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${email}${phone ? ` &nbsp;·&nbsp; ${phone}` : ""}</p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      <tr>
        <td width="50%" style="vertical-align:top;padding-right:16px;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Amount</p>
          <p style="margin:0;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">$${parseFloat(amount).toLocaleString()} CAD</p>
        </td>
        <td width="50%" style="vertical-align:top;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Scheduled</p>
          <p style="margin:0 0 2px;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${date}</p>
          <p style="margin:0;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${time}</p>
        </td>
      </tr>
    </table>
    ${details ? `
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Project Details</p>
    <p style="margin:0 0 32px;font-size:14px;color:#374151;line-height:1.75;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${details}</p>
    ` : ""}
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <a href="mailto:${email}?subject=Re:%20Your%20Lumiere%20Order"
       style="display:inline-block;background:#1d1d1f;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:50px;letter-spacing:0.04em;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Reply to ${name.split(" ")[0]} &nbsp;&rarr;
    </a>
  `);
}

function orderAfterpayEmailHtml({ name, email, phone, amount, date, time, details, invoiceId }) {
  return baseEmailWrapper(`
    <h1 style="margin:0 0 8px;font-size:26px;font-weight:700;color:#1d1d1f;letter-spacing:-0.4px;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">New Order — Afterpay Invoice Sent</h1>
    <p style="margin:0 0 36px;font-size:13px;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Afterpay installments &nbsp;·&nbsp; $${parseFloat(amount).toLocaleString()} CAD &nbsp;·&nbsp; <span style="font-family:monospace;font-size:11px;">${invoiceId}</span>
    </p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Client</p>
    <p style="margin:0 0 4px;font-size:20px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${name}</p>
    <p style="margin:0 0 32px;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${email}${phone ? ` &nbsp;·&nbsp; ${phone}` : ""}</p>
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      <tr>
        <td width="50%" style="vertical-align:top;padding-right:16px;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Invoice Amount</p>
          <p style="margin:0;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">$${parseFloat(amount).toLocaleString()} CAD</p>
        </td>
        <td width="50%" style="vertical-align:top;">
          <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Scheduled</p>
          <p style="margin:0 0 2px;font-size:15px;font-weight:600;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${date}</p>
          <p style="margin:0;font-size:13px;color:#6b7280;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${time}</p>
        </td>
      </tr>
    </table>
    ${details ? `
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <p style="margin:0 0 6px;font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#9ca3af;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">Project Details</p>
    <p style="margin:0 0 32px;font-size:14px;color:#374151;line-height:1.75;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">${details}</p>
    ` : ""}
    <div style="height:1px;background:#f0f0f0;margin-bottom:32px;"></div>
    <a href="mailto:${email}?subject=Re:%20Your%20Lumiere%20Order"
       style="display:inline-block;background:#1d1d1f;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:50px;letter-spacing:0.04em;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;">
      Reply to ${name.split(" ")[0]} &nbsp;&rarr;
    </a>
  `);
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(request) {
  try {
    const fd = await request.formData();

    const type    = fd.get("type") || "inquiry";
    const name    = fd.get("name");
    const email   = fd.get("email");
    const phone   = fd.get("phone") || "";
    const date    = fd.get("date");
    const time    = fd.get("time");
    const details = fd.get("details") || "";

    if (!name || !email || !date || !time) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // ── Inquiry: no payment, just send notification email ──────────────────
    if (type === "inquiry") {
      const service = fd.get("service") || "";
      try {
        await resend.emails.send({
          from:    "Lumiere Lighting <onboarding@resend.dev>",
          to:      "ashanavishka81@gmail.com",
          replyTo: email,
          subject: `New Consultation Inquiry — ${name}`,
          html:    inquiryEmailHtml({ name, email, phone, service, date, time, details }),
        });
      } catch (emailErr) {
        console.error("Inquiry notification email failed:", emailErr);
      }
      return NextResponse.json({ success: true });
    }

    // ── Order — card payment ───────────────────────────────────────────────
    if (type === "order-card") {
      const amount   = parseFloat(fd.get("amount"));
      const sourceId = fd.get("sourceId");

      if (!sourceId || isNaN(amount) || amount < 2000 || amount > 4000) {
        return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
      }

      const result = await squareClient.payments.create({
        sourceId,
        idempotencyKey: crypto.randomUUID(),
        amountMoney: { amount: BigInt(Math.round(amount * 100)), currency: "CAD" },
        locationId: process.env.SQUARE_LOCATION_ID,
        note: `Lighting installation — ${name} — ${date} at ${time}`,
      });

      const paymentId = result.payment.id;

      try {
        await resend.emails.send({
          from:    "Lumiere Lighting <onboarding@resend.dev>",
          to:      "ashanavishka81@gmail.com",
          replyTo: email,
          subject: `New Order — ${name} — $${amount.toLocaleString()} CAD`,
          html:    orderCardEmailHtml({ name, email, phone, amount, date, time, details, paymentId }),
        });
      } catch (emailErr) {
        console.error("Order card notification email failed (payment was successful):", emailErr);
      }

      return NextResponse.json({ success: true, paymentId });
    }

    // ── Order — Afterpay invoice ───────────────────────────────────────────
    if (type === "order-afterpay") {
      const amount = parseFloat(fd.get("amount"));

      if (isNaN(amount) || amount < 2000 || amount > 4000) {
        return NextResponse.json({ error: "Invalid order amount." }, { status: 400 });
      }

      const amountCents = Math.round(amount * 100);
      const nameParts   = name.trim().split(" ");
      const givenName   = nameParts[0];
      const familyName  = nameParts.slice(1).join(" ") || givenName;

      // Due date 30 days from today
      const due = new Date();
      due.setDate(due.getDate() + 30);
      const dueDate = due.toISOString().split("T")[0];

      // 1. Create Square customer
      const customerResult = await squareClient.customers.create({
        idempotencyKey: crypto.randomUUID(),
        givenName,
        familyName,
        emailAddress: email,
        phoneNumber:  phone || undefined,
      });
      const customerId = customerResult.customer.id;

      // 2. Create order
      const orderResult = await squareClient.orders.create({
        idempotencyKey: crypto.randomUUID(),
        order: {
          locationId: process.env.SQUARE_LOCATION_ID,
          customerId,
          lineItems: [{
            name:     `Lighting Installation — ${date} at ${time}`,
            quantity: "1",
            basePriceMoney: { amount: BigInt(amountCents), currency: "CAD" },
          }],
          ...(details ? { metadata: { details } } : {}),
        },
      });
      const orderId = orderResult.order.id;

      // 3. Create invoice with Afterpay enabled
      const invoiceResult = await squareClient.invoices.create({
        idempotencyKey: crypto.randomUUID(),
        invoice: {
          orderId,
          primaryRecipient: { customerId },
          paymentRequests: [{
            requestType: "BALANCE",
            dueDate,
            acceptedPaymentMethods: {
              card:              true,
              afterpayClearpay:  true,
            },
          }],
          deliveryMethod: "EMAIL",
          title:          "Lumiere Lighting Installation",
          description:    details || `Installation on ${date} at ${time}`,
        },
      });

      const invoiceId      = invoiceResult.invoice.id;
      const invoiceVersion = invoiceResult.invoice.version;

      // 4. Publish (sends the invoice email to the customer via Square)
      await squareClient.invoices.publish({
        invoiceId,
        version:        invoiceVersion,
        idempotencyKey: crypto.randomUUID(),
      });

      // 5. Notify admin
      try {
        await resend.emails.send({
          from:    "Lumiere Lighting <onboarding@resend.dev>",
          to:      "ashanavishka81@gmail.com",
          replyTo: email,
          subject: `New Afterpay Order — ${name} — $${amount.toLocaleString()} CAD`,
          html:    orderAfterpayEmailHtml({ name, email, phone, amount, date, time, details, invoiceId }),
        });
      } catch (emailErr) {
        console.error("Afterpay invoice notification email failed (invoice was sent):", emailErr);
      }

      return NextResponse.json({ success: true, invoiceId });
    }

    return NextResponse.json({ error: "Unknown request type." }, { status: 400 });

  } catch (err) {
    console.error("Booking error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
