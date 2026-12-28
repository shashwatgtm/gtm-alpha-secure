# GTM Alpha Privacy Policy

Last updated: 28 December 2026. The same policy is published at https://gtmalpha.gtmhelix.com/privacy.

Helix GTM Consulting ("we", "us", "our") decides how the personal data collected through this website and the GTM Alpha tools is used. Contact: Shashwat Ghosh, shashwat@gtmhelix.com

## What we collect

- **Free EPIC audit form (website):** your name and role, company name, company description, GTM challenge, industry, business stage, team size, monthly budget, primary focus, company website and LinkedIn URL, and, if you choose to give them, your contract value band, deal cycle band, net revenue retention band, number of addressable accounts, main deal source, primary market and whether you offer self-serve sign-up. The form sends them to `/api/premium-audit`, which builds your report in that request and returns it to your browser. Our code does not store or log them, except the GTM challenge, the company web address and the date (see Audits from the same company). The form itself does not ask for your email address, and no payment is taken.
- **Audits from the same company:** from 13 November 2026, when you give a company website on the form, we keep your GTM challenge, the company domain (the website address without www) and the day of the audit (store "audit-memory"). Free mail domains and shared hosts are never kept or matched. Audits are kept for 90 days, then deleted automatically. On request we delete them within 30 days. Shashwat Ghosh and people he gives access to our hosting account at Netlify can read the GTM challenge. A colleague with a work email address at the same company domain can ask to read it: they write to shashwat@gtmhelix.com from that address, we check it and, if we give access, we send them the text there. Anyone who later enters the same company website sees only that an audit was run and how many days ago, never the text.
- **EPIC audit API:** new audits are not kept. Inputs sent to `/api/epic-audit` are used only to build the result; our code does not store them. Audits saved by earlier versions (store "epic-audits") are deleted on request within 30 days.
- **MCP server (`/mcp`, also `/mcp-sse`, and the npm package):** receives the tool name and inputs of each call and uses them only to build the reply. Our code does not store or log the inputs or the reply. It does count the call (see Usage counts). The npm package runs on your computer and sends nothing to us.
- **Usage counts:** since 17 October 2026, each audit from the free EPIC audit form or the EPIC audit API, and each GTM Alpha tool call, adds one record to a usage count in Netlify's storage for this site. Each record holds only the day of the call (records made before 13 November 2026 also hold the time), this site's name and the tool's name, one word for the kind of app (such as `claude`, `chatgpt` or `browser`, read from the User-Agent header) and whether the call came from the website or an AI assistant. It never holds your answers, your inputs, the report, your IP address or the full User-Agent.
- **Older records:** earlier versions of this site saved the answers people gave in an older consultation form, in the same database at Netlify. For orders placed when that form took payments, the record also holds the service chosen and its price. These records hold no card or bank details. Nothing adds to them now, and they are deleted on request within 30 days.
- **Helix history:** optional. If you turn it on in the cookie bar, your own browser keeps the Helix pages and guides you visit and your tool runs, including inputs and the start of the answer, for 30 days. Nothing is attached to an enquiry unless you tick Attach.
- **Automatically:** our pages run consent-gated visit analytics (loading 1 second after the page): Google Analytics sets no analytics cookies until the visitor selects Accept, Ahrefs Web Analytics sets no cookies, the choice is kept in the browser (localStorage "helix-consent"), and only the page path and the kind of lead (form thank-you page, Calendly click, email click or connect link click) are sent, never a form field, an email address, a tool input or a tool answer. Netlify processes each request (including IP address) and keeps its own logs. Pages load their fonts and images from this site, and load no other third-party scripts apart from Google Analytics and Ahrefs Web Analytics.

## Retention

- Audits from the free EPIC audit form (GTM challenge, company domain and day, store "audit-memory"): Audits are kept for 90 days, then deleted automatically. On request we delete them within 30 days.
- Other free EPIC audit form answers and reports, EPIC audit API inputs and results, and MCP tool inputs and results: not stored.
- Stored records (store "epic-audits", and the older stores "pending-payments", "gtm-consultations" and "consultations", which nothing writes to now): kept until you ask us to delete them, and deleted on request within 30 days. There is no automatic deletion.
- Usage counts: From 13 November 2026, usage count records keep only the day of the call, not the time, and every record is deleted after 90 days. They cannot be linked to you, so we cannot find or delete one person's records.
- Netlify request logs: kept by Netlify under its own policy.

## Sharing

Netlify (hosting, usage counts, audits kept for 90 days, database, logs), Google (Google Workspace, our email provider, for the emails you or a colleague send us and our replies), a colleague at the same company domain whom we give access to the GTM challenge (see Audits from the same company), and legal authorities when required by law. We do not sell your data, share it with competitors or use it to train AI models.

## Your rights

Under GDPR (EU), DPDP (India), CCPA (California) and similar laws, you can ask for a copy of your personal data, have wrong data corrected, have your data deleted, receive it in a file a computer can read, limit how we use it, object to uses based on our legitimate interests, and withdraw your consent where we rely on it.

To use these rights, email shashwat@gtmhelix.com with the subject "Data Rights Request". Audits kept from the free EPIC audit form since 13 November 2026 carry your GTM challenge, the company domain and the day. Older EPIC audit API and consultation records carry the company name you gave and the time they were saved. So please include your company name or website and roughly when you used the site. We find and delete records by hand within 30 days. If you have concerns, contact us first. You can also complain to your local data protection authority.

## Where your data is processed

India, where we are based, and the United States, where Netlify hosts the site and processes this data under its own data processing terms.

## Children and changes

GTM Alpha is not meant for anyone under 18. We do not knowingly collect data from children. We may update this policy. Changes are published at https://gtmalpha.gtmhelix.com/privacy with a new date.

## Security

HTTPS for all traffic, security headers on every page, no user accounts or passwords held by us and no payments taken, rate limits (30 requests a minute per visitor across the website's API paths, 300 a minute on the MCP server), a hidden form field that refuses automated submissions, and no public endpoint that reads stored records back.

Size limits: a request to the free EPIC audit form or the EPIC audit API may hold at most 32,000 bytes, with at most 4,000 characters for the company description and for the GTM challenge; a request to the GTM Alpha tools may hold at most 65,536 bytes, with at most 4,000 characters in each text input.
