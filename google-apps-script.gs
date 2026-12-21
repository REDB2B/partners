/**
 * PANTHEON GROUP — Google Apps Script (Web App)
 * Принимает заявку с лендинга -> Отправляет Lead в Facebook CAPI -> Записывает в Google Таблицу -> Отбивает в Telegram группу
 */

const CONFIG = {
  TG_BOT_TOKEN: '9146517885:AAESEFUAtXHbyWQiH1daCZ2gl02BLSjTUw8',
  TG_CHAT_ID: '-5345508809',
  FB_PIXEL_ID: '1455708923071950',
  FB_CAPI_TOKEN: 'EAAfHHOA19yUBSWqwbWgOpAiWgWjV9JZAgPwVCTWjU1shmr4iJ0zSA9FrtZA6FRoqC8X43SNuybTSAx02xI13iKg9BYjcrKRMfViA7t6ZC1rAnV6S2rdOsAcatXQlxh3XHAy0v1cyxEIO6uv0m6M23wur7MvX65VucAZAyDdarZBmXssIq1ti0R7hpjaoZCGVyTRAZDZD',
  SHEET_NAME: 'Заявки'
};

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const telegram = (data.telegram || '').trim();
    const format = (data.format || 'Не указан').trim();
    const pixel = (data.pixel || CONFIG.FB_PIXEL_ID).trim();
    const campaignId = (data.campaign_id || '—').trim() || '—';
    const adsetId = (data.adset_id || '—').trim() || '—';
    const adId = (data.ad_id || '—').trim() || '—';
    const eventId = data.event_id || ('lead_' + Date.now());

    // Время по Москве (МСК)
    const mskTime = Utilities.formatDate(new Date(), 'Europe/Moscow', 'dd.MM.yyyy, HH:mm:ss');

    // 1. Отправка события Lead в Facebook Conversions API (CAPI)
    const capiStatus = sendFacebookCapiLead({
      pixelId: pixel,
      eventId: eventId,
      telegram: telegram,
      format: format,
      pageUrl: data.page_url || '',
      userAgent: data.user_agent || '',
      fbp: data.fbp || '',
      fbc: data.fbc || ''
    });

    // 2. Запись в Google Таблицу
    saveToSheet([
      mskTime,
      telegram,
      format,
      pixel,
      campaignId,
      adsetId,
      adId,
      capiStatus,
      eventId
    ]);

    // 3. Формирование и отправка отбива в Telegram
    const cleanUsername = telegram.replace(/^@/, '').replace(/^https?:\/\/t\.me\//i, '');
    const tgDisplay = telegram.startsWith('@') ? telegram : '@' + cleanUsername;
    const tgLink = 'https://t.me/' + encodeURIComponent(cleanUsername);

    const messageText =
      `✈️ <b>Telegram:</b> ${escapeHtml(tgDisplay)} (<a href="${tgLink}">Написать</a>)\n` +
      `<b>Интересующий формат:</b> ${escapeHtml(format)}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `📊 <b>Трафик FB:</b>\n` +
      `• Pixel: <code>${escapeHtml(pixel)}</code>\n` +
      `• Campaign ID: <code>${escapeHtml(campaignId)}</code>\n` +
      `• AdSet ID: <code>${escapeHtml(adsetId)}</code>\n` +
      `• Ad ID: <code>${escapeHtml(adId)}</code>\n` +
      `• FB CAPI: ${capiStatus}\n` +
      `───────────────────\n` +
      `🕒 <b>Время (МСК):</b> ${mskTime}`;

    sendTelegramMessage(messageText);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, capi: capiStatus }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function sendFacebookCapiLead(params) {
  try {
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(params.pixelId)}/events?access_token=${encodeURIComponent(CONFIG.FB_CAPI_TOKEN)}`;

    const userData = {};
    if (params.userAgent) userData.client_user_agent = params.userAgent;
    if (params.fbp) userData.fbp = params.fbp;
    if (params.fbc) userData.fbc = params.fbc;
    if (params.telegram) userData.external_id = [sha256Hex(params.telegram.toLowerCase())];

    const payload = {
      data: [
        {
          event_name: 'Lead',
          event_time: Math.floor(Date.now() / 1000),
          event_id: params.eventId,
          action_source: 'website',
          event_source_url: params.pageUrl || undefined,
          user_data: userData,
          custom_data: {
            content_name: params.format
          }
        }
      ]
    };

    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const code = res.getResponseCode();
    const json = JSON.parse(res.getContentText() || '{}');

    if (code >= 200 && code < 300 && json.events_received >= 1) {
      return `✅ Отбито (${json.events_received} ev)`;
    }
    return `⚠️ Ошибка (${code})`;
  } catch (e) {
    return '⚠️ Ошибка CAPI';
  }
}

function sendTelegramMessage(htmlText) {
  const url = `https://api.telegram.org/bot${CONFIG.TG_BOT_TOKEN}/sendMessage`;
  const payload = {
    chat_id: CONFIG.TG_CHAT_ID,
    text: htmlText,
    parse_mode: 'HTML',
    disable_web_page_preview: true
  };

  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
}

function saveToSheet(row) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Время (МСК)',
      'Telegram',
      'Интересующий формат',
      'Pixel',
      'Campaign ID',
      'AdSet ID',
      'Ad ID',
      'FB CAPI',
      'Event ID'
    ]);
  }
  sheet.appendRow(row);
}

function sha256Hex(str) {
  const rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, str, Utilities.Charset.UTF_8);
  return rawHash.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
