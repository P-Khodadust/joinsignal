# Setup guide

From a new account to the first join reported to Meta. It takes about ten minutes. You need:

- a Telegram channel you own, or where you may add admins
- access to your website's custom code, or no website at all (see [the ready-made page](#no-website))
- a Meta pixel, and developer access to the business it belongs to

The **Setup** page in JoinSignal has the same three steps and ticks them off as you go.

## 1. Connect your Telegram channel

1. In Telegram, open [@BotFather](https://t.me/BotFather), send `/newbot` and answer its two questions. It replies with a token.
2. Paste the token into **Setup** and press **Connect bot**.
3. Press **Choose channel in Telegram**, pick your channel and confirm. The bot only needs the right to add members, so you can turn everything else off.

Setup shows your channel's name a few seconds later.

Use a new bot. A bot can only report to one service, so JoinSignal refuses a bot that already works somewhere else.

**Private channel where people ask to join?** Turn on **Let the bot approve each person** in Settings. The bot then accepts everyone who comes through your join buttons, and leaves other requests to you.

## 2. Add JoinSignal to your website

There are two things to place, both on the Setup page:

- **The snippet**, once, in the head of every page.
- **The join link**, as the address of every join button. Keep its ending, `#joinsignal`. That is how the snippet knows which buttons to handle.

First check that your website's address is listed under **Settings → Websites**. Visits from any other address are refused. `www.` makes no difference.

### Wix

You need a site with a [connected domain](https://support.wix.com/en/article/embedding-custom-code-to-your-site).

1. In your site's dashboard, open **Settings**, then **Custom Code** under Development & integrations.
2. Press **+ Add Custom Code** and paste the snippet.
3. Choose **All pages** and place the code in **Head**. Press **Apply**.
4. In the editor, select your join button, link it to a web address and paste the join link. Publish.

Wix deletes custom code when you switch the site to another domain, so add the snippet again after that.

### Webflow

You need a paid [Site plan](https://help.webflow.com/hc/en-us/articles/33961232582419-Choose-a-Site-plan) for the site, or a paid Workspace.

1. Open **Site settings**, then the [**Custom code**](https://help.webflow.com/hc/en-us/articles/33961357265299) tab.
2. Paste the snippet into **Head code** and press **Save changes**.
3. In the Designer, select your join button and paste the join link as its URL.
4. Publish the site. Custom code doesn't run in the Designer.

If you test on the `webflow.io` address, add that one under **Settings → Websites** too.

### WordPress

On WordPress.com you need the [Personal plan or higher](https://wordpress.com/support/adding-code-to-headers/). On your own hosting, any version works.

1. Install and activate the free plugin [WPCode](https://wordpress.org/plugins/insert-headers-and-footers/) (Insert Headers and Footers).
2. Open **Code Snippets → Header & Footer**, paste the snippet into **Header** and save.
3. Edit your join button and paste the join link as its address.
4. If you use a caching plugin, clear its cache.

### Any other website

Paste the snippet before `</head>` and use the join link on your buttons:

```html
<a href="https://t.me/+AbCdEf123456#joinsignal">Join on Telegram</a>
```

### No website

Every project has a ready-made page with a headline, a text and a join button. Point your ads at it. Its address and texts are under **Settings → Ready-made page**.

### Check it

Open your website once. Setup ticks the step off within seconds, and the visit appears in the **Live log**.

## 3. Connect your Meta pixel

1. In [Events Manager](https://business.facebook.com/events_manager2), choose your pixel. Its ID is under its name.
2. Open the **Settings** tab, find **Conversions API** and choose [**Generate access token**](https://developers.facebook.com/documentation/ads-commerce/conversions-api/get-started). Meta only shows this link to people with developer access to the business.
3. Paste both into **Setup** and press **Connect pixel**.
4. In Events Manager, open **Test events** and copy the code shown there. Paste it into **Send a test event**. Meta's answer appears right away, and the event shows up in Events Manager within about half a minute.

Meta also counts test events in your ad results, so send only a few.

### Does your website already use the Meta pixel?

Keep it for page views. But make sure it doesn't send the same event when someone clicks the join button, or Meta counts clicks as results again.

## 4. Set up your ads

- **Goal:** choose the event that JoinSignal sends as the conversion event of your ad set. It is `Lead`, unless you changed it in Settings.
- **Campaign names:** paste this into the ad's **URL parameters**, and the dashboard can tell your campaigns apart:

  ```
  utm_source={{site_source_name}}&utm_campaign={{campaign.name}}
  ```

  Meta fills in the names. It uses the name a campaign had when you first published it, even if you rename it later.

## If something doesn't work

| What you see | What to do |
|---|---|
| Setup keeps waiting for the bot to become an admin | Open the channel's admin list, remove the bot and press **Choose channel in Telegram** again. The bot needs the right to add members. |
| No visits in the Live log | Open your website and look in the browser console. JoinSignal says there if the website isn't on your list. Otherwise the snippet isn't on that page, or a cache still serves the old one. |
| Visits, but no clicks | The button's address must be the whole join link, ending in `#joinsignal`. |
| Someone joined, but isn't counted | They were already a member, used another link, or got the link from a friend. New members from other links have their own line on the Overview. |
| Meta didn't accept an event | Open **Meta's answer** in the Live log. An expired token is the usual reason. Save a new one, and the failed joins of the last 7 days are sent again. |
