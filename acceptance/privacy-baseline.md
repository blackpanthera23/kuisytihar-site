# Privacy policy baseline (task 16.5; Requirement 12.3)

Every statement of `privacy.html` on `main` before the rebuild, in document
order. `scripts/privacy-diff.mjs` (`npm run privacy:diff`) compares this list
with the built `dist/privacy.html` and lists each statement as unchanged,
changed (punctuation only), changed (wording) or missing. Akmal reviews every
changed or missing statement at task 16.6. Do not edit a row to make the diff
pass: the rows record what the public page said.

- Source: `privacy.html` on `main` at commit
  `b2ec0dd0aadb1749410285d0aee2e9a27b3244a2` (committed 2026-10-27; the page
  itself says it was last updated on 13 October 2026). `origin/main` holds the
  same file (checked with `git diff --quiet main origin/main -- privacy.html`
  on 2026-11-30).
- Generated with `node scripts/privacy-diff.mjs --print-baseline b2ec0dd`, so
  the text is exactly the page's visible text, em dashes included.
- Splitting rule: a statement is one sentence of visible text inside `<main>`,
  taken from its `p`, `li`, `dd` and other block elements. A block is split
  after ".", "!" or "?" when whitespace and a capital letter, a digit, a quote
  or "(" follow, so "Meta Platforms, Inc." does not end a sentence. A list
  item with one sentence is one statement. A `dt` and the `dd` after it make
  one statement, "label: value". Headings are not statements; the Section
  column is the nearest heading above the statement (`Privacy policy.` is the
  page's `h1`). Left out: the related-pages `nav` (links only) and the
  `.section-head` label ("A4", "PRIVACY POLICY"), which repeats the title.
- 68 statements, P01 to P68. IDs are stable: never renumber them.

| ID | Section | Statement |
| --- | --- | --- |
| P01 | Privacy policy. | This policy covers the Meta apps and integrations built and operated by Kuisytihar Digital Hub (SSM registration 202403000557, JM0997416-U), a sole proprietorship in Kedah, Malaysia. |
| P02 | Privacy policy. | It applies to apps that connect to Instagram and Threads through the official Meta APIs. |
| P03 | Privacy policy. | It was last updated on 13 October 2026. |
| P04 | Privacy policy. | A dated note is added below whenever the policy changes. |
| P05 | Who this policy covers | Two groups of people interact with our Meta apps: |
| P06 | Who this policy covers | Account holders — the business or individual who authorises our app to act on their Instagram or Threads account. |
| P07 | Who this policy covers | The app is currently used to manage accounts operated by Kuisytihar Digital Hub and its clients. |
| P08 | Who this policy covers | People who interact with those accounts — anyone who comments on a post, mentions the account, or sends a message that our app processes so the account holder can reply. |
| P09 | What data we collect | We collect only what the Meta APIs deliver to us and what is needed to operate the integration: |
| P10 | What data we collect | Account credentials and identifiers — the Instagram or Threads account ID, username, and the access token Meta issues when an account holder authorises the app. |
| P11 | What data we collect | Tokens are stored encrypted and are used only to perform actions the account holder has authorised. |
| P12 | What data we collect | Content delivered by Meta webhooks — the text of a comment or mention, the comment ID, the ID of the post it belongs to, and the commenter's public username and account ID. |
| P13 | What data we collect | Processing records — what our system decided to do with a comment (whether it was answered, skipped, or flagged), the reply text, timestamps, and error details when something fails. |
| P14 | What data we collect | Configuration — the campaigns and keywords an account holder sets up, and the reply templates they choose. |
| P15 | What data we collect | We do not collect passwords, we do not ask for login credentials for any platform, and we do not scrape Instagram or Threads. |
| P16 | What data we collect | We do not collect payment card details, and we do not run advertising or behavioural tracking pixels on this website. |
| P17 | How we use the data | To authenticate an account holder and connect their Instagram or Threads account. |
| P18 | How we use the data | To receive comments and mentions through Meta's webhooks and decide whether a reply is appropriate. |
| P19 | How we use the data | To send a reply through the official Meta API when one is warranted, and to avoid sending the same reply twice. |
| P20 | How we use the data | To show the account holder what was sent, and to diagnose failures. |
| P21 | How we use the data | We do not sell data. |
| P22 | How we use the data | We do not use it to build advertising audiences, and we do not use it to train machine learning models. |
| P23 | Automated processing and human review | Replies drafted by our system are reviewed and approved by a person before they are published, unless the account holder has explicitly enabled automatic sending for their own account. |
| P24 | Automated processing and human review | Decisions are made from the comment text and the configuration the account holder set. |
| P25 | Automated processing and human review | No automated decision made by our system affects anyone's access to a service, credit, employment, or any similar right. |
| P26 | Who we share data with | Data is shared only with the service providers required to run the integration: |
| P27 | Who we share data with | Meta Platforms, Inc. — the Instagram and Threads APIs are the source of the data and the destination of any reply we send. |
| P28 | Who we share data with | Hosting and infrastructure providers — the servers and databases that run the app, located in the European Union and Singapore. |
| P29 | Who we share data with | Model inference providers — where a reply is drafted by a language model, the comment text and the account holder's configuration are sent to the inference provider that returns the draft. |
| P30 | Who we share data with | No account holder credentials are sent. |
| P31 | Who we share data with | We disclose data to anyone else only where the law requires it, or where it is necessary to protect the rights and safety of a person. |
| P32 | How long we keep it | Access tokens — kept while the account holder keeps the integration connected, and deleted when they disconnect it. |
| P33 | How long we keep it | Comment and reply records — kept for up to 12 months so an account holder can review what was sent and so duplicate replies are prevented, then deleted. |
| P34 | How long we keep it | Webhook payloads — kept briefly for diagnostics, and removed on the same schedule as the processing records. |
| P35 | How to disconnect and how to request deletion | You have two ways to remove your data: |
| P36 | How to disconnect and how to request deletion | Disconnect from Meta. |
| P37 | How to disconnect and how to request deletion | Open your Instagram or Threads settings, find the apps connected to your account, and remove our app. |
| P38 | How to disconnect and how to request deletion | Meta revokes the access token immediately. |
| P39 | How to disconnect and how to request deletion | You can also use Facebook's apps and websites settings. |
| P40 | How to disconnect and how to request deletion | Ask us to delete your data. |
| P41 | How to disconnect and how to request deletion | Email akmal@kuisytihar.com with the subject Data deletion request and the Instagram or Threads username involved. |
| P42 | How to disconnect and how to request deletion | We will confirm within 7 days and complete the deletion within 30 days. |
| P43 | How to disconnect and how to request deletion | When we delete data we remove the stored access token, the comment and reply records, and any webhook payloads tied to that account. |
| P44 | How to disconnect and how to request deletion | Deletion is permanent. |
| P45 | How to disconnect and how to request deletion | We will tell you if any specific item cannot be deleted and why. |
| P46 | Security | Access tokens are encrypted at rest. |
| P47 | Security | Access to the production systems is limited to the operator of Kuisytihar Digital Hub. |
| P48 | Security | Traffic to and from Meta is over HTTPS. |
| P49 | Security | Webhook payloads are verified with an HMAC signature before they are processed, so a payload that does not come from Meta is rejected. |
| P50 | Security | No system is perfectly secure. |
| P51 | Security | If we become aware of a breach that affects your data, we will notify affected account holders and the relevant authorities as required by law. |
| P52 | Children | Our apps are business tools. |
| P53 | Children | They are not directed at children, and we do not knowingly collect data from anyone under 13, or under the minimum age required by the platform in their country. |
| P54 | Booking appointments | The booking buttons on this website open a Google Calendar appointment schedule operated by Kuisytihar Digital Hub. |
| P55 | Booking appointments | The form asks for your first name, last name, email address and anything you choose to type into the description field. |
| P56 | Booking appointments | Google processes that submission on our behalf and sends both sides a calendar invitation. |
| P57 | Booking appointments | Google's handling of the data is governed by the Google Privacy Policy. |
| P58 | Booking appointments | We use the details only to run the booked call and to keep a record of it. |
| P59 | Booking appointments | To cancel or delete a booking, use the link in the confirmation email or email us at the address below. |
| P60 | Changes to this policy | When this policy changes, the new version is published at this URL with a new date, and a dated entry is added to the changelog. |
| P61 | Changes to this policy | Continuing to use an app after a change means you accept the updated policy. |
| P62 | Contact | Questions about this policy, or about how your data is handled, go to: |
| P63 | Contact | Business: Kuisytihar Digital Hub |
| P64 | Contact | SSM registration: 202403000557 (JM0997416-U) |
| P65 | Contact | Email: akmal@kuisytihar.com |
| P66 | Contact | Location: Kedah, Malaysia |
| P67 | Contact | This policy covers the Meta apps operated by Kuisytihar Digital Hub. |
| P68 | Contact | It does not cover how Meta itself handles data, which is governed by Meta's own privacy policies. |
