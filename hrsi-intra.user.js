// ==UserScript==
// @name         HRSI INTRA
// @namespace    http://tampermonkey.net/
// @version      X.1
// @description  Combined: SIM→RB (v3.5) + RB→CCT + RB→Airtable + Contacts + BU + Country + Reference
// @author       aljin
// @match        https://t.corp.amazon.com/*
// @match        https://rosebread.aka.amazon.com/*
// @match        https://na.vici.pars.amazon.dev/*
// @match        https://airtable.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @require       https://code.jquery.com/jquery-3.6.0.min.js
// ==/UserScript==

// ============================================================
// CONFIGURE BEFORE USE
// Update the values below to match your environment.
// ============================================================
// @match URLs in the header above must also be updated if your
// internal tool domains differ.
// ============================================================

(function () {
    'use strict';

    if (window.tampermonkeyUnifiedScriptLoaded) return;
    window.tampermonkeyUnifiedScriptLoaded = true;
    if (window !== window.top) return;

    // ----------------------------------------------------------
    // URL CONSTANTS — update these to match your environment
    // ----------------------------------------------------------

    // Internal ticket / SIM tool — used to open cases and extract SIM IDs
    const SIM_TOOL_BASE_URL = 'https://your-sim-tool.example.com';

    // Rosebread (supplier management tool) base URL
    const ROSEBREAD_BASE_URL = 'https://your-rosebread-instance.example.com';

    // Vici case creation URL
    const VICI_CREATE_CASE_URL = 'https://your-vici-instance.example.com/cpr#/createCase';

    // Internal phonetool / people directory API
    const PHONETOOL_API_URL = 'https://your-phonetool-api.example.com/users/';

    // Airtable view URLs (one per audit company)
    // Format: https://airtable.com/<base_id>/<table_id>/<view_id>
    const AIRTABLE_QIMA_URL     = 'https://airtable.com/YOUR_AIRTABLE_QIMA_URL';
    const AIRTABLE_ARCHE_URL    = 'https://airtable.com/YOUR_AIRTABLE_ARCHE_URL';
    const AIRTABLE_BUREAU_URL   = 'https://airtable.com/YOUR_AIRTABLE_BUREAU_URL';
    const AIRTABLE_EUROFINS_URL = 'https://airtable.com/YOUR_AIRTABLE_EUROFINS_URL';

    // ----------------------------------------------------------

    const currentHref = window.location.href;
    const hostname = window.location.hostname;

    if (!(currentHref.includes('amazon.com') ||
          currentHref.includes('amazon.dev') ||
          currentHref.includes('airtable.com'))) return;

    // ================================================================
    // CONFIG
    // ================================================================

    const CONFIG = {
        organizationMapping: {
            'Arche Advisors': 'A34VEQBA2062ZY',
            'Bureau Veritas': 'A9O4YOFHHX84Y',
            'ELEVATE': 'A1F83G8C2ARO7P',
            'Elevate': 'A1F83G8C2ARO7P',
            'Eurofin': 'A16DNHT4J03G5V',
            'Eurofins': 'A16DNHT4J03G5V',
            'Intertek': 'ATVPDKIKX0DER',
            'QIMA': 'A3DWYIK6Y9EEQB',
            'SGS': 'A2EUQ1WTGCTBG2'
        },
        organizationDisplayMapping: {
            'Arche Advisors': 'Arche Advisors',
            'Bureau Veritas': 'Bureau Veritas',
            'ELEVATE': 'ELEVATE',
            'Elevate': 'ELEVATE',
            'Eurofin': 'Eurofins',
            'Eurofins': 'Eurofins',
            'Intertek': 'Intertek',
            'QIMA': 'QIMA',
            'SGS': 'SGS'
        },
        valueMapping: {
            'Afghanistan':'AF','Albania':'AL','Algeria':'DZ','American Samoa':'AS',
            'Andorra':'AD','Angola':'AO','Anguilla':'AI','Antarctica':'AQ',
            'Antigua and Barbuda':'AG','Argentina':'AR','Armenia':'AM','Aruba':'AW',
            'Australia':'AU','Austria':'AT','Azerbaijan':'AZ','Bahamas':'BS',
            'Bahrain':'BH','Bangladesh':'BD','Barbados':'BB','Belarus':'BY',
            'Belgium':'BE','Belize':'BZ','Benin':'BJ','Bermuda':'BM',
            'Bhutan':'BT','Bolivia':'BO','Bosnia and Herzegovina':'BA','Botswana':'BW',
            'Bouvet Island':'BV','Brazil':'BR','British Indian Ocean Territory':'IO',
            'British Virgin Islands':'VG','Brunei':'BN','Bulgaria':'BG',
            'Burkina Faso':'BF','Burundi':'BI','Cambodia':'KH','Cameroon':'CM',
            'Canada':'CA','Cape Verde':'CV','Cayman Islands':'KY',
            'Central African Republic':'CF','Chad':'TD','Chile':'CL','China':'CN',
            'Christmas Island':'CX','Cocos (Keeling) Islands':'CC','Colombia':'CO',
            'Comoros':'KM','Democratic Republic of the Congo':'CD',
            'Republic of the Congo':'CG','Cook Islands':'CK','Costa Rica':'CR',
            "Cote d'Ivoire":'CI','Croatia':'HR','Cuba':'CU','Curacao':'CW',
            'Cyprus':'CY','Czech Republic':'CZ','Denmark':'DK','Djibouti':'DJ',
            'Dominica':'DM','Dominican Republic':'DO','Ecuador':'EC','Egypt':'EG',
            'El Salvador':'SV','Equatorial Guinea':'GQ','Eritrea':'ER','Estonia':'EE',
            'Ethiopia':'ET','Falkland Islands':'FK','Faroe Islands':'FO','Fiji':'FJ',
            'Finland':'FI','France':'FR','French Guiana':'GF','French Polynesia':'PF',
            'French Southern Territories':'TF','Gabon':'GA','Gambia':'GM',
            'Georgia':'GE','Germany':'DE','Ghana':'GH','Gibraltar':'GI',
            'Greece':'GR','Greenland':'GL','Grenada':'GD','Guadeloupe':'GP',
            'Guam':'GU','Guatemala':'GT','Guernsey':'GG','Guinea':'GN',
            'Guinea-Bissau':'GW','Guyana':'GY','Haiti':'HT','Honduras':'HN',
            'Hong Kong':'HK','Hungary':'HU','Iceland':'IS','India':'IN',
            'Indonesia':'ID','Iran':'IR','Iraq':'IQ','Ireland':'IE',
            'Isle of Man':'IM','Israel':'IL','Italy':'IT','Jamaica':'JM',
            'Japan':'JP','Jersey':'JE','Jordan':'JO','Kazakhstan':'KZ',
            'Kenya':'KE','Kiribati':'KI','North Korea':'KP','South Korea':'KR',
            'Kosovo':'XK','Kuwait':'KW','Kyrgyzstan':'KG','Laos':'LA',
            'Latvia':'LV','Lebanon':'LB','Lesotho':'LS','Liberia':'LR',
            'Libya':'LY','Liechtenstein':'LI','Lithuania':'LT','Luxembourg':'LU',
            'Macau':'MO','Macedonia':'MK','Madagascar':'MG','Malawi':'MW',
            'Malaysia':'MY','Maldives':'MV','Mali':'ML','Malta':'MT',
            'Marshall Islands':'MH','Martinique':'MQ','Mauritania':'MR',
            'Mauritius':'MU','Mayotte':'YT','Mexico':'MX','Micronesia':'FM',
            'Moldova':'MD','Monaco':'MC','Mongolia':'MN','Montenegro':'ME',
            'Montserrat':'MS','Morocco':'MA','Mozambique':'MZ','Myanmar':'MM',
            'Namibia':'NA','Nauru':'NR','Nepal':'NP','Netherlands':'NL',
            'New Caledonia':'NC','New Zealand':'NZ','Nicaragua':'NI','Niger':'NE',
            'Nigeria':'NG','Niue':'NU','Norfolk Island':'NF',
            'Northern Mariana Islands':'MP','Norway':'NO','Oman':'OM',
            'Pakistan':'PK','Palau':'PW','Palestine':'PS','Panama':'PA',
            'Papua New Guinea':'PG','Paraguay':'PY','Peru':'PE','Philippines':'PH',
            'Pitcairn Islands':'PN','Poland':'PL','Portugal':'PT','Puerto Rico':'PR',
            'Qatar':'QA','Reunion':'RE','Romania':'RO','Russia':'RU',
            'Rwanda':'RW','Saint Barthelemy':'BL','Saint Helena':'SH',
            'Saint Kitts and Nevis':'KN','Saint Lucia':'LC','Saint Martin':'MF',
            'Saint Pierre and Miquelon':'PM','Saint Vincent and the Grenadines':'VC',
            'Samoa':'WS','San Marino':'SM','Sao Tome and Principe':'ST',
            'Saudi Arabia':'SA','Senegal':'SN','Serbia':'RS','Seychelles':'SC',
            'Sierra Leone':'SL','Singapore':'SG','Sint Maarten':'SX','Slovakia':'SK',
            'Slovenia':'SI','Solomon Islands':'SB','Somalia':'SO','South Africa':'ZA',
            'South Georgia':'GS','South Sudan':'SS','Spain':'ES','Sri Lanka':'LK',
            'Sudan':'SD','Suriname':'SR','Svalbard':'SJ','Swaziland':'SZ',
            'Sweden':'SE','Switzerland':'CH','Syria':'SY','Taiwan':'TW',
            'Tajikistan':'TJ','Tanzania':'TZ','Thailand':'TH','Timor-Leste':'TL',
            'Togo':'TG','Tokelau':'TK','Tonga':'TO','Trinidad and Tobago':'TT',
            'Tunisia':'TN','Turkey':'TR','Turkmenistan':'TM',
            'Turks and Caicos Islands':'TC','Tuvalu':'TV','Uganda':'UG',
            'Ukraine':'UA','United Arab Emirates':'AE','United Kingdom':'GB',
            'United States':'US','Uruguay':'UY','Uzbekistan':'UZ','Vanuatu':'VU',
            'Vatican City':'VA','Venezuela':'VE','Vietnam':'VN','Virgin Islands':'VI',
            'Wallis and Futuna':'WF','Western Sahara':'EH','Yemen':'YE',
            'Zambia':'ZM','Zimbabwe':'ZW',
            'Initial Audit':'INITIAL_AUDIT','Maintenance Audit':'MAINTENANCE',
            'Supplier Certification':'SUPPLIER_CERTIFICATION',
            'Verification Audit':'VERIFICATION_AUDIT','None':'NONE',
            'Scheduled':'SCHEDULED','Semi-Announced':'SEMI_ANNOUNCED',
            'Unannounced':'UNANNOUNCED',
            'Alexa':'ALEXA','Amazon Collection':'AMAZON_COLLECTION',
            'Amazon Fresh':'AMAZON_FRESH','Amazon Imaging':'AMAZON_IMAGING',
            'Amazon Logistics DSP':'AMAZON_LOGISTICS_DSP',
            'Amazon Robotics':'AMAZON_ROBOTICS','Amazon Studios':'AMAZON_STUDIOS',
            'AU Accelerator':'AU_ACCELERATOR','AWS':'AWS',
            'AWS AI Devices':'AWS_AI_DEVICES','Bespoke Solutions':'BESPOKE_SOLUTIONS',
            'Blink':'BLINK','CA Accelerator':'CA_ACCELERATOR',
            'Consumables':'CONSUMABLES','DE Accelerator':'DE_ACCELERATOR',
            'Eero':'EERO','ES Accelerator':'ES_ACCELERATOR',
            'EU Accelerator':'EU_ACCELERATOR','EU Consumables':'EU_CONSUMABLES',
            'EU Consumables 3P Licensed Brands':'EU_CONSUMABLES_3P_LICENSED_BRANDS',
            'EU HPB Cobrands':'EU_HPB_COBRANDS','EU OTS Softlines':'EU_OTS_SOFTLINES',
            'EU Private Brands Hardlines':'EU_PRIVATE_BRANDS_HARDLINES',
            'EU Procurement':'EU_PROCUREMENT',
            'EU-GDC Softlines Non-Direct':'EU_SOFTLINES',
            'EU SPB Cobrands':'EU_SPB_COBRANDS','F3':'F3','Fabric.com':'FABRIC',
            'Fashion Accelerator':'FASHION_ACCELERATOR','FloJo':'FLOJO',
            'FR Accelerator':'FR_ACCELERATOR','Global Outsourcing':'GLOBAL_OUTSOURCING',
            'HMR':'HMR','IHM':'IHM','IN Accelerator':'IN_ACCELERATOR',
            'IN ALB Consumables':'IN_ALB_CONSUMABLES',
            'IN ALB Hardlines':'IN_ALB_HARDLINES',
            'IN ALB Softlines':'IN_ALB_SOFTLINES',
            'India Private Label Consumables':'INDIA_PRIVATE_LABEL_CONSUMABLES',
            'India Private Label Hardlines':'INDIA_PRIVATE_LABEL_HARDLINES',
            'India Private Label Softlines':'INDIA_PRIVATE_LABEL_SOFTLINES',
            'IT Accelerator':'IT_ACCELERATOR','Jadoo':'JADOO',
            'JP Accelerator':'JP_ACCELERATOR','JP Consumables':'JP_CONSUMABLES',
            'JP Private Brands Hardlines':'JP_PRIVATE_BRANDS_HARDLINES',
            'JP Private Brands Softlines':'JP_PRIVATE_BRANDS_SOFTLINES',
            'JP SPB Cobrands':'JP_SPB_COBRANDS','KOR':'KOR','Kuiper':'KUIPER',
            'Lab126':'LAB126','Locker':'LOCKER','Made for Kindle':'MADE_FOR_KINDLE',
            'Merch':'MERCH','Merch Hardlines':'MERCH_HARDLINES','MFA':'MFA',
            'MX Accelerator':'MX_ACCELERATOR','NA Accelerator':'NA_ACCELERATOR',
            'NA HPB Cobrands':'NA_HPB_COBRANDS','Physical Stores':'PHYSICAL_STORES',
            'Prime Air':'PRIME_AIR','Private Brands Hardlines':'PRIVATE_BRANDS_HARDLINES',
            'Private Brands Furniture':'PRIVATE_BRANDS_FURNITURE',
            'US-GDC Softlines Apparel Non-Direct':'PRIVATE_LABEL_FASHION',
            'Rhapsody':'RHAPSODY','Ring':'RING','Shop Bop':'SHOP_BOP',
            'Softlines Mills':'SOFTLINES_MILLS','Twitch':'TWITCH',
            'UK Accelerator':'UK_ACCELERATOR','US Accelerator':'US_ACCELERATOR',
            'Global Softlines Direct':'US_SOFTLINES_DIRECT',
            'US-GDC Softlines Non-Apparel Non-Direct':'US_SOFTLINES_NON_DIRECT',
            'US SPB Cobrands':'US_SPB','WWOps':'WWOps',
            'Worldwide Private Brands':'WWPB','Zappos':'ZAPPOS','Zoox':'ZOOX'
        },
        selectors: {
            siteId: ['input[name="id"][value*="ST-"]','.siteId .a-box-inner','[class*="site-id"]'],
            auditId: ['input[value*="A-"]','[class*="audit-id"]'],
            contactsTable: ['.contactsContent table','.contacts table','table']
        },
        urls: {
            viciCreateCase: VICI_CREATE_CASE_URL,
            phonetoolApi: PHONETOOL_API_URL,
            airtableQIMA: AIRTABLE_QIMA_URL,
            airtableArche: AIRTABLE_ARCHE_URL,
            airtableBureau: AIRTABLE_BUREAU_URL,
            airtableEurofins: AIRTABLE_EUROFINS_URL
        },
        airtableFieldMappings: {
            'QIMA': [
                { key: 'auditId',      label: 'Audit Number',  type: 'linkedRecord', name: 'Audit Number' },
                { key: 'siteId',       label: 'Site ID',       type: 'linkedRecord', name: 'Site ID' },
                { key: 'country',      label: 'Country',       type: 'dropdown',     name: 'Country' },
                { key: 'auditType',    label: 'Audit Type',    type: 'dropdown',     name: 'Audit Type' },
                { key: 'scheduleType', label: 'Schedule Type', type: 'dropdown',     name: 'Schedule Type' },
                { key: 'month',        label: 'Month',         type: 'dropdown',     name: 'Month' },
                { key: 'todaysDate',   label: 'Today',         type: 'date',         name: "Today's Date" }
            ],
            'Arche Advisors': [
                { key: 'auditId',      label: 'Audit Number',                    type: 'text',         name: 'Audit Number' },
                { key: 'siteId',       label: 'Site ID ',                         type: 'linkedRecord', name: 'Site ID' },
                { key: 'country',      label: 'Country',                          type: 'dropdown',     name: 'Country' },
                { key: 'auditType',    label: 'Audit Type',                       type: 'dropdown',     name: 'Audit Type' },
                { key: 'scheduleType', label: 'Schedule Type',                    type: 'dropdown',     name: 'Schedule Type' },
                { key: 'month',        label: 'Month',                            type: 'dropdown',     name: 'Month' },
                { key: 'todaysDate',   label: 'audit_ordered_date_by_amazon',     type: 'date',         name: "Today's Date" }
            ],
            'Bureau Veritas': [
                { key: 'auditId',      label: 'Audit Number',                                          type: 'text',     name: 'Audit Number' },
                { key: 'siteId',       label: 'Site ID',                                                type: 'text',     name: 'Site ID' },
                { key: 'country',      label: 'Country: Where the audit is going to be scheduled',      type: 'dropdown', name: 'Country' },
                { key: 'auditType',    label: 'Audit Type',                                             type: 'dropdown', name: 'Audit Type' },
                { key: 'scheduleType', label: 'Schedule Type',                                          type: 'dropdown', name: 'Schedule Type' },
                { key: 'month',        label: 'Month',                                                  type: 'dropdown', name: 'Month' },
                { key: 'todaysDate',   label: 'Audit ordered date by Amazon',                           type: 'date',     name: "Today's Date" }
            ],
            'Eurofins': [
                { key: 'auditId',      label: 'Audit Number',       type: 'text',     name: 'Audit Number' },
                { key: 'siteId',       label: 'Site ID',            type: 'text',     name: 'Site ID' },
                { key: 'country',      label: 'Country',            type: 'dropdown', name: 'Country' },
                { key: 'auditType',    label: 'Audit Type',         type: 'dropdown', name: 'Audit Type' },
                { key: 'scheduleType', label: 'Schedule Type',      type: 'dropdown', name: 'Schedule Type' },
                { key: 'todaysDate',   label: 'Audit ordered date', type: 'date',     name: 'Audit Ordered Date' }
            ]
        },
        scheduleTypeMap: {
            'None': '',
            'Scheduled': 'Announced',
            'Semi-Announced': 'Semi Announced'
        },
        auditTypeMap: {
            'Initial Audit': 'Initial Audit',
            'Initial audit': 'Initial Audit',
            'Re-Audit': 'Re-Audit',
            'Re-audit': 'Re-Audit',
            'Follow-Up Audit': 'Follow-Up Audit',
            'Follow-up Audit': 'Follow-Up Audit',
            'Follow-up audit': 'Follow-Up Audit',
            'Annual Audit': 'Annual Audit',
            'Annual audit': 'Annual Audit',
            'Maintenance Audit': 'Maintenance audit',
            'Maintenance audit': 'Maintenance audit'
        }
    };

    // ================================================================
    // ROUTING
    // ================================================================

    try {
        if (hostname === 't.corp.amazon.com') {
            initSIMPage();
        } else if (hostname.includes('rosebread')) {
            initRosebreadPage();
        } else if (currentHref.includes('na.vici.pars.amazon.dev') && currentHref.includes('createCase')) {
            fillFormWithStoredData();
        } else if (currentHref.includes('airtable.com')) {
            addPasteButtonForAirtable();
        }
    } catch (error) {
        console.error('Unified script error:', error);
    }

    // ================================================================
    // UTILITY FUNCTIONS
    // ================================================================

    function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

    function waitFor(conditionFn, timeout = 800, interval = 30) {
        return new Promise(resolve => {
            const start = Date.now();
            const check = () => {
                const result = conditionFn();
                if (result) return resolve(result);
                if (Date.now() - start >= timeout) return resolve(null);
                setTimeout(check, interval);
            };
            check();
        });
    }

    function getTodaysDate(format = 'MM/DD/YYYY') {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        switch (format) {
            case 'YYYY-MM-DD': return `${year}-${month}-${day}`;
            case 'DD/MM/YYYY': return `${day}/${month}/${year}`;
            case 'M/D/YYYY': return `${now.getMonth() + 1}/${now.getDate()}/${year}`;
            case 'MM/DD/YYYY':
            default: return `${month}/${day}/${year}`;
        }
    }

    function findByXpath(xpath) {
        try {
            return document.evaluate(xpath, document, null,
                XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
        } catch (e) { return null; }
    }

    function findAllByXpath(xpath) {
        const results = [];
        try {
            const snapshot = document.evaluate(xpath, document, null,
                XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
            for (let i = 0; i < snapshot.snapshotLength; i++) results.push(snapshot.snapshotItem(i));
        } catch (e) {}
        return results;
    }

    function setNativeValue(input, value) {
        if (!input || !value) return;
        input.focus();
        const proto = input.tagName === 'TEXTAREA'
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) setter.call(input, value);
        else input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    }

    function getPageJQuery() {
        if (typeof unsafeWindow !== 'undefined' && unsafeWindow.jQuery &&
            typeof unsafeWindow.jQuery.fn?.select2 === 'function') return unsafeWindow.jQuery;
        if (typeof window.jQuery !== 'undefined' &&
            typeof window.jQuery.fn?.select2 === 'function') return window.jQuery;
        return unsafeWindow?.jQuery || unsafeWindow?.$ || window.jQuery || window.$ || null;
    }

    function isVisible(element) {
        if (!element) return false;
        try {
            const style = window.getComputedStyle(element);
            return style.display !== 'none' && style.visibility !== 'hidden' &&
                   style.opacity !== '0' && element.offsetParent !== null;
        } catch (e) { return false; }
    }

    function detectPageContext() {
        const url = window.location.href.toLowerCase();
        const hash = window.location.hash.toLowerCase();
        const bodyText = document.body?.innerText?.toLowerCase() || '';
        if (hash.includes('#site') || hash.includes('siteid=')) return 'site';
        if (hash.includes('#company') || hash.includes('companyid=')) return 'company';
        if (url.includes('/site') || url.includes('facility') ||
            bodyText.includes('site detail') || bodyText.includes('facility detail')) return 'site';
        if (url.includes('/company') || url.includes('supplier') || url.includes('/hq') ||
            bodyText.includes('company detail') || bodyText.includes('supplier detail')) return 'company';
        if (document.querySelector('form.site.create, form.site.active')) return 'site';
        if (document.querySelector('form.company.create, form.company.active')) return 'company';
        return 'unknown';
    }

    function makeDraggable(el, handle) {
        let dragging = false, ox, oy;
        const dragHandle = handle || el;
        dragHandle.addEventListener('mousedown', e => {
            dragging = true;
            ox = e.clientX - el.getBoundingClientRect().left;
            oy = e.clientY - el.getBoundingClientRect().top;
            dragHandle.style.cursor = 'grabbing';
        });
        document.addEventListener('mousemove', e => {
            if (!dragging) return;
            el.style.left = (e.clientX - ox) + 'px';
            el.style.top = (e.clientY - oy) + 'px';
            el.style.right = 'auto'; el.style.bottom = 'auto';
            el.style.position = 'fixed';
        });
        document.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false; dragHandle.style.cursor = handle ? 'move' : 'pointer';
            try { localStorage.setItem('simRBPos', JSON.stringify({ left: el.style.left, top: el.style.top })); } catch (_) {}
        });
    }

    function loadPosition(el) {
        try {
            const p = JSON.parse(localStorage.getItem('simRBPos'));
            if (p) { el.style.left = p.left; el.style.top = p.top; el.style.right = 'auto'; }
        } catch (_) {}
    }

    function getDirectText(element) {
        let text = '';
        for (const node of element.childNodes) {
            if (node.nodeType === Node.TEXT_NODE) {
                text += node.textContent;
            }
        }
        return text.trim();
    }

    // ================================================================
    // EXTRACT ALL FIELDS FROM SIM TEXT
    // ================================================================

    function extractAllFields(text) {
        const sameLocation = /Is the Company\/HQ\/Supplier and Site\/Facility at the same location\?\s*Yes/i.test(text);
        const fields = {
            sameLocation,
            company: extractSectionFields(text, 'Company Information'),
            site: sameLocation
                ? extractSectionFields(text, 'Company Information')
                : extractSectionFields(text, 'Site Information'),
            businessUnit: null,
            contactsAreCommon: false
        };
        const buPatterns = [
            /Amazon\s*Business\s*Unit[:\s]*(.+)/i,
            /Business\s*Unit[:\s]*(.+)/i,
            /BU[:\s]*(.+)/i,
            /=== Business Unit ===[:\s]*(.+)/i
        ];
        for (const p of buPatterns) {
            const m = text.match(p);
            if (m?.[1]) {
                const bu = m[1].trim().replace(/[*_]/g, '');
                if (bu && bu.length > 1) { fields.businessUnit = bu; break; }
            }
        }
        if (/Is the Site\/Facility contact the same with HQ\/Company\/Supplier\?\s*Yes/i.test(text) ||
            /contacts?\s*(?:are\s*)?common/i.test(text)) fields.contactsAreCommon = true;
        return fields;
    }

    function extractSectionFields(text, sectionName) {
        const sectionRegex = new RegExp(
            `=== ${sectionName} ===([\\s\\S]*?)(?=\\*\\*|=== (?!${sectionName})|$)`, 'i'
        );
        const sectionMatch = text.match(sectionRegex);
        if (!sectionMatch) return {};
        const block = sectionMatch[1];

        const get = (key) => {
            const regex = new RegExp(`${key}[: \\t]*([^\\n]*)`, 'i');
            const m = block.match(regex);
            return m ? m[1].trim() : '';
        };

        return {
            name: get('Name'),
            address: get('Address'),
            city: get('City'),
            state: get('State'),
            postalCode: get('Postal Code') || get('Zip Code') || get('Pin Code') || get('Postal'),
            country: get('Country'),
            contact: get('Contact'),
            email: get('Email'),
            phone: get('Phone'),
            function: get('Function')
        };
    }

    function extractProductionStatus(text) {
        const patterns = [
            /Production\s*Status\s*[:\-]\s*(.+)/i,
            /Site\s*Status\s*[:\-]\s*(Active|Pre[- ]?production|Inactive|Closed|Phasing\s*Out)/i,
            /Status\s*[:\-]\s*(Active|Pre[- ]?production|Inactive|Closed|Phasing\s*Out)/i
        ];
        for (const p of patterns) {
            const m = text.match(p);
            if (m?.[1]) {
                const val = m[1].trim().replace(/[*_]/g, '');
                if (val && val.length > 1) return val;
            }
        }
        return 'Active';
    }

    function extractStrategicSupplier(text) {
        const patterns = [
            /Strategic\s*Supplier(?:\s*Site)?\s*[:\-]\s*(Yes|No)/i,
            /Is\s*(?:this\s*a?\s*)?Strategic\s*Supplier(?:\s*Site)?\s*[?]?\s*(Yes|No)/i
        ];
        for (const p of patterns) {
            const m = text.match(p);
            if (m?.[1]) return m[1].trim();
        }
        return 'No';
    }

    // ================================================================
    // setCountryOnNativeSelect
    // ================================================================

    async function setCountryOnNativeSelect(selectEl, countryName) {
        const lowerCountry = countryName.toLowerCase();
        let targetValue = null;

        for (const opt of selectEl.options) {
            if (opt.textContent.trim().toLowerCase() === lowerCountry) { targetValue = opt.value; break; }
        }
        if (!targetValue) {
            for (const opt of selectEl.options) {
                if (opt.textContent.trim().toLowerCase().includes(lowerCountry)) { targetValue = opt.value; break; }
            }
        }
        if (!targetValue) {
            const firstWord = lowerCountry.split(' ')[0];
            for (const opt of selectEl.options) {
                if (opt.textContent.trim().toLowerCase().includes(firstWord)) { targetValue = opt.value; break; }
            }
        }

        if (targetValue) {
            selectEl.value = targetValue;
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            selectEl.dispatchEvent(new Event('input', { bubbles: true }));
            const $j = getPageJQuery();
            if ($j) {
                try { $j(selectEl).val(targetValue).trigger('change').trigger('change.select2'); } catch (e) {}
            }
            console.log('✅ Country set on native select:', countryName);
            return true;
        }
        console.warn('❌ Country not found in native select:', countryName);
        return false;
    }

    // ================================================================
    // COUNTRY DROPDOWN SELECTION
    // ================================================================

    async function tryProgrammaticSelect2Country(root, countryName) {
        const $j = getPageJQuery();
        if (!$j) return false;
        try {
            const searchRoots = [];
            const modals = document.querySelectorAll(
                '.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"]'
            );
            for (const m of modals) {
                if (m.offsetParent !== null) searchRoots.push(m);
            }
            searchRoots.push(root || document);

            for (const searchRoot of searchRoots) {
                const specificSelectors = [
                    'select[name="country"]',
                    'select[id*="country"]',
                    'select.country'
                ];
                for (const selector of specificSelectors) {
                    const sel = searchRoot.querySelector
                        ? searchRoot.querySelector(selector)
                        : document.querySelector(selector);
                    if (!sel) continue;

                    let targetValue = null;
                    const lowerCountry = countryName.toLowerCase();

                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase() === lowerCountry) { targetValue = opt.value; break; }
                    }
                    if (!targetValue) {
                        for (const opt of sel.options) {
                            if (opt.textContent.trim().toLowerCase().includes(lowerCountry)) { targetValue = opt.value; break; }
                        }
                    }
                    if (!targetValue) {
                        const fw = lowerCountry.split(' ')[0];
                        for (const opt of sel.options) {
                            if (opt.textContent.trim().toLowerCase().includes(fw)) { targetValue = opt.value; break; }
                        }
                    }

                    if (targetValue) {
                        sel.value = targetValue;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                        try { $j(sel).val(targetValue).trigger('change').trigger('change.select2'); } catch (e) {}
                        console.log('✅ Country auto-filled programmatically (specific):', countryName);
                        return true;
                    }
                }

                const selects = searchRoot.querySelectorAll
                    ? searchRoot.querySelectorAll('select')
                    : document.querySelectorAll('select');
                for (const sel of selects) {
                    let isCountrySelect = false;
                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase().includes('choose a country') ||
                            opt.textContent.trim().toLowerCase() === 'select a country') {
                            isCountrySelect = true; break;
                        }
                    }
                    if (!isCountrySelect) continue;

                    let targetValue = null;
                    const lowerCountry = countryName.toLowerCase();
                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase() === lowerCountry) { targetValue = opt.value; break; }
                    }
                    if (!targetValue) {
                        for (const opt of sel.options) {
                            if (opt.textContent.trim().toLowerCase().includes(lowerCountry)) { targetValue = opt.value; break; }
                        }
                    }
                    if (!targetValue) {
                        const fw = lowerCountry.split(' ')[0];
                        for (const opt of sel.options) {
                            if (opt.textContent.trim().toLowerCase().includes(fw)) { targetValue = opt.value; break; }
                        }
                    }
                    if (targetValue) {
                        sel.value = targetValue;
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                        try { $j(sel).val(targetValue).trigger('change').trigger('change.select2'); } catch (e) {}
                        console.log('✅ Country auto-filled programmatically (placeholder):', countryName);
                        return true;
                    }
                }
            }
        } catch (e) {
            console.warn('Programmatic country fill failed:', e);
        }
        return false;
    }

    async function fillCountryDropdown(context, countryName) {
        if (!countryName) return false;
        console.log('🌍 Auto-filling country dropdown with:', countryName);

        const programmaticResult = await tryProgrammaticSelect2Country(context, countryName);
        if (programmaticResult) return true;

        const root = context || document;
        let clickTarget = null;

        const rbSelectors = ['#select2-country-ty-container', '[id^="select2-country"]'];
        const allPopovers = document.querySelectorAll(
            '.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"], .a-modal-scroller'
        );
        for (const sel of rbSelectors) {
            for (const pop of allPopovers) {
                const el = pop.querySelector(sel);
                if (el) {
                    const s2Sel = el.closest('.select2-selection') ||
                                  el.closest('.select2-container')?.querySelector('.select2-selection');
                    if (s2Sel && s2Sel.offsetParent !== null) { clickTarget = s2Sel; break; }
                }
            }
            if (clickTarget) break;
        }
        if (!clickTarget) {
            for (const sel of rbSelectors) {
                const el = document.querySelector(sel);
                if (el) {
                    const s2Sel = el.closest('.select2-selection') ||
                                  el.closest('.select2-container')?.querySelector('.select2-selection');
                    if (s2Sel && s2Sel.offsetParent !== null) { clickTarget = s2Sel; break; }
                }
            }
        }
        if (!clickTarget) {
            const nativeSelectors = ['select[name="country"]','select[id*="country"]','select.country'];
            const searchContexts = [...allPopovers, root === document ? document : root, document];
            for (const ctx of searchContexts) {
                if (!ctx?.querySelector) continue;
                for (const ns of nativeSelectors) {
                    const nativeSel = ctx.querySelector(ns);
                    if (!nativeSel) continue;
                    const s2Container = nativeSel.nextElementSibling;
                    if (s2Container && s2Container.classList.contains('select2-container')) {
                        const s2Sel = s2Container.querySelector('.select2-selection');
                        if (s2Sel && s2Sel.offsetParent !== null) { clickTarget = s2Sel; break; }
                    }
                }
                if (clickTarget) break;
            }
        }
        if (!clickTarget) {
            const companyCountrySelectors = [
                'form.company.create div.a-column.a-span6.a-span-last fieldset.a-spacing-top-medium .select2-container .select2-selection',
                'form.company.create div.a-span6.a-span-last fieldset.a-spacing-top-medium .select2-selection',
                'form.company.create fieldset.a-spacing-top-medium .select2-container .select2-selection',
            ];
            for (const sel of companyCountrySelectors) {
                for (const pop of allPopovers) {
                    const el = pop.querySelector(sel);
                    if (el && el.offsetParent !== null) { clickTarget = el; break; }
                }
                if (clickTarget) break;
                const el = document.querySelector(sel);
                if (el && el.offsetParent !== null) { clickTarget = el; break; }
            }
        }
        if (!clickTarget) {
            const siteCountrySelectors = [
                'form.site.create div.a-column.a-span6.a-span-last fieldset.a-spacing-top-medium .select2-container .select2-selection',
                'form.site.create div.a-span6.a-span-last fieldset.a-spacing-top-medium .select2-selection',
                'form.site.create fieldset.a-spacing-top-medium .select2-container .select2-selection',
                'form.site.create.active div.a-column.a-span6.a-span-last fieldset .select2-container .select2-selection',
            ];
            for (const sel of siteCountrySelectors) {
                const el = document.querySelector(sel);
                if (el && el.offsetParent !== null) { clickTarget = el; break; }
            }
        }
        if (!clickTarget) {
            const allSelects = (root === document ? document : root).querySelectorAll('select');
            for (const sel of allSelects) {
                let isCountry = false;
                for (const opt of sel.options) {
                    if (opt.textContent.trim().toLowerCase().includes('choose a country') ||
                        opt.textContent.trim().toLowerCase() === 'select a country') { isCountry = true; break; }
                }
                if (!isCountry) continue;
                const s2Container = sel.nextElementSibling;
                if (s2Container && s2Container.classList.contains('select2-container')) {
                    clickTarget = s2Container.querySelector('.select2-selection') || s2Container;
                } else {
                    return await setCountryOnNativeSelect(sel, countryName);
                }
                break;
            }
        }
        if (!clickTarget) {
            for (const modal of allPopovers) {
                if (modal.offsetParent === null) continue;
                const selects = modal.querySelectorAll('select');
                for (const sel of selects) {
                    let isCountry = false;
                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase().includes('choose a country')) { isCountry = true; break; }
                    }
                    if (!isCountry) continue;
                    const s2 = sel.nextElementSibling;
                    if (s2 && s2.classList.contains('select2-container')) {
                        clickTarget = s2.querySelector('.select2-selection') || s2;
                    } else {
                        return await setCountryOnNativeSelect(sel, countryName);
                    }
                    break;
                }
                if (clickTarget) break;
            }
        }
        if (!clickTarget) {
            const allRendered = document.querySelectorAll('.select2-selection__rendered, .select2-selection__placeholder');
            for (const r of allRendered) {
                const txt = r.textContent.trim().toLowerCase();
                if (txt.includes('choose a country') || txt === 'country') {
                    const sel = r.closest('.select2-selection');
                    if (sel && sel.offsetParent !== null) { clickTarget = sel; break; }
                }
            }
        }
        if (!clickTarget) {
            const labels = document.querySelectorAll('label');
            for (const lbl of labels) {
                const txt = lbl.textContent.trim().toLowerCase();
                if (txt === 'country' || txt === 'country/region' || txt === 'country *') {
                    const parent = lbl.closest('fieldset') || lbl.closest('div') || lbl.parentElement;
                    if (parent) {
                        const s2 = parent.querySelector('.select2-container .select2-selection');
                        if (s2 && s2.offsetParent !== null) { clickTarget = s2; break; }
                    }
                }
            }
        }
        if (!clickTarget) { console.warn('❌ Country dropdown not found'); return false; }

        clickTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(400);
        clickTarget.click();
        await delay(1000);

        let searchField = await waitForSelect2Search();
        if (searchField) {
            searchField.focus();
            searchField.value = countryName;
            searchField.dispatchEvent(new Event('input', { bubbles: true }));
            searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
            await delay(1200);

            if (!selectMatchingOption(countryName)) {
                const shortName = countryName.split(' ')[0];
                searchField.value = shortName;
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(1000);

                if (!selectMatchingOption(countryName)) {
                    const first = document.querySelector('.select2-results__option:not(.select2-results__message)');
                    if (first) {
                        first.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                        first.click();
                    } else {
                        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
                        return false;
                    }
                }
            }
            return true;
        }
        return false;
    }

    // ================================================================
    // SIM PAGE — t.corp.amazon.com
    // ================================================================

    function initSIMPage() {
        const ui = document.createElement('div');
        ui.id = 'sim-to-rb-ui';
        ui.style.cssText = `position:fixed;top:20px;right:20px;background:linear-gradient(135deg,#667eea,#764ba2);padding:18px;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.3);z-index:999999;min-width:250px;max-width:300px;font-family:'Amazon Ember',Arial,sans-serif;`;

        const header = document.createElement('div');
        header.textContent = '🚀 HRSI INTRA';
        header.style.cssText = `color:#fff;font-weight:bold;font-size:18px;margin-bottom:16px;cursor:move;text-align:center;text-shadow:0 2px 4px rgba(0,0,0,.2);padding-bottom:12px;border-bottom:2px solid rgba(255,255,255,.3);`;

        const btn = document.createElement('button');
        btn.innerHTML = `<div style="font-weight:bold;margin-bottom:4px;">📋 Extract & Send to RB</div><div style="font-size:11px;opacity:.9;">Site or Company creation</div>`;
        btn.style.cssText = `width:100%;padding:12px;border:2px solid rgba(255,255,255,.3);border-radius:8px;cursor:pointer;text-align:left;background:rgba(255,255,255,.1);color:#fff;transition:all .3s ease;`;
        btn.onmouseenter = () => { btn.style.background = 'rgba(255,255,255,.25)'; btn.style.transform = 'translateY(-2px)'; };
        btn.onmouseleave = () => { btn.style.background = 'rgba(255,255,255,.1)'; btn.style.transform = 'translateY(0)'; };
        btn.onclick = openSIMModal;

        const minBtn = document.createElement('button');
        minBtn.innerHTML = '−';
        minBtn.style.cssText = `position:absolute;top:10px;right:10px;background:rgba(255,255,255,.2);color:#fff;border:none;width:24px;height:24px;border-radius:50%;cursor:pointer;font-size:18px;line-height:20px;padding:0;`;
        let min = false;
        minBtn.onclick = () => { min = !min; btn.style.display = min ? 'none' : 'block'; minBtn.innerHTML = min ? '+' : '−'; ui.style.minWidth = min ? '0' : '250px'; };

        ui.append(minBtn, header, btn);
        document.body.appendChild(ui);
        makeDraggable(ui, header);
        loadPosition(ui);
    }

    function extractSIMId() {
        const u1 = window.location.href.match(/t\.corp\.amazon\.com\/([A-Za-z0-9_-]+)/);
        if (u1?.[1] && !['issues', 'search', 'create'].includes(u1[1])) return u1[1];
        const u2 = window.location.href.match(/t\.corp\.amazon\.com\/issues\/([A-Za-z0-9_-]+)/);
        if (u2?.[1]) return u2[1];
        const bodyText = document.body.innerText || '';
        const bodyMatch = bodyText.match(/IDs:\s*([A-Za-z0-9]+)/);
        if (bodyMatch?.[1]) return bodyMatch[1];
        const dMatch = bodyText.match(/\b(D\d{6,})\b/);
        if (dMatch?.[1]) return dMatch[1];
        const t = document.title.match(/(D\d{6,}|V\d{6,}|SIM-\d+|[A-Z]+-\d{4,})/);
        if (t?.[1]) return t[1];
        for (const el of document.querySelectorAll('h1,h2,.ticket-id,.issue-id,[data-ticket-id]')) {
            const m = (el.textContent || el.getAttribute('data-ticket-id') || '').match(/(D\d{6,}|V\d{6,}|SIM-\d+|[A-Z]+-\d{4,})/);
            if (m) return m[1];
        }
        const manual = prompt('Could not auto-detect SIM ID.\nPlease enter it:');
        return manual ? manual.trim() : '';
    }

    function openSIMModal() {
        const simId = extractSIMId();
        const overlay = document.createElement('div');
        overlay.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.7);display:flex;justify-content:center;align-items:center;z-index:1000000;`;
        const box = document.createElement('div');
        box.style.cssText = `background:#fff;padding:30px;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.3);max-width:420px;width:90%;`;

        const mdEl = findByXpath("//div[@class='markdown-preview']");
        const mdText = mdEl ? mdEl.textContent : '';
        let previewHTML = '';
        if (mdText) {
            const fields = extractAllFields(mdText);
            previewHTML = `<div style="margin-bottom:12px;padding:10px;background:#f8f9fa;border-radius:6px;font-size:12px;color:#555;border:1px solid #e0e0e0;">
                <div><b>Company:</b> ${fields.company?.name || 'N/A'}</div>
                <div><b>Site:</b> ${fields.site?.name || 'N/A'}</div>
                <div><b>Country:</b> ${fields.company?.country || fields.site?.country || 'N/A'}</div>
                <div><b>BU:</b> ${fields.businessUnit || 'N/A'}</div>
            </div>`;
        }

        box.innerHTML = `
            <h2 style="margin:0 0 20px;color:#232f3e;">Select Rosebread Option</h2>
            <div style="margin-bottom:16px;">
                <label style="display:block;margin-bottom:10px;cursor:pointer;"><input type="radio" name="rbOpt" value="site" style="margin-right:8px;"> Site Creation</label>
                <label style="display:block;cursor:pointer;"><input type="radio" name="rbOpt" value="company" style="margin-right:8px;"> Company Creation</label>
            </div>
            ${simId ? `<div style="margin-bottom:10px;padding:10px;background:#f0f4ff;border-radius:6px;font-size:13px;color:#444;"><strong>Detected SIM ID:</strong> ${simId}</div>` : ''}
            ${previewHTML}
            <div style="display:flex;gap:10px;justify-content:flex-end;">
                <button id="simCancel" style="padding:10px 20px;background:#d5d9d9;border:none;border-radius:5px;cursor:pointer;">Cancel</button>
                <button id="simProceed" style="padding:10px 20px;background:#ff9900;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">Proceed</button>
            </div>`;
        overlay.appendChild(box);
        document.body.appendChild(overlay);
        box.querySelector('#simCancel').onclick = () => overlay.remove();
        box.querySelector('#simProceed').onclick = () => {
            const sel = box.querySelector('input[name="rbOpt"]:checked');
            if (!sel) { alert('Please select an option'); return; }
            if (mdEl) GM_setValue('markdownText', mdEl.textContent);
            const finalId = simId || extractSIMId();
            if (finalId) GM_setValue('simId', finalId);
            GM_setValue('creationType', sel.value);
            if (sel.value === 'site') window.open(ROSEBREAD_BASE_URL + '/#site', '_blank');
            else window.open(ROSEBREAD_BASE_URL + '/', '_blank');
            overlay.remove();
        };
    }

    // ================================================================
    // ROSEBREAD PAGE — INITIALIZATION
    // ================================================================

    function initRosebreadPage() {
        function route() {
            const text = GM_getValue('markdownText', '');
            const type = GM_getValue('creationType', '');
            const hash = window.location.hash;
            if (!text || !type) return;

            const maxWait = 15000;
            const start = Date.now();
            const poll = setInterval(() => {
                if (Date.now() - start > maxWait) {
                    clearInterval(poll);
                    console.warn('⏰ Timed out waiting for Rosebread forms');
                    return;
                }
                const hasSiteForm = document.querySelector('input[placeholder="Enter a site name"]');
                const hasCreateBtn = findByXpath("//*[@id='createSite']/span/span/span");

                if (type === 'site' && hash.includes('site') && !hash.includes('siteId=') && hasSiteForm) {
                    clearInterval(poll);
                    handleSiteCreation(text);
                                    } else if (type === 'company' && !hash.includes('site') && hasCreateBtn) {
                    clearInterval(poll);
                    handleCompanyCreation();
                }
            }, 500);
        }
        if (document.readyState === 'complete') setTimeout(route, 1000);
        else window.addEventListener('load', () => setTimeout(route, 1000));

        const setupUI = () => {
            setTimeout(createFloatingMenu, 800);
            watchForCompanyModal();
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupUI);
        else setupUI();

        const simId = GM_getValue('simId', '');
        if (simId) scheduleReferenceFill(simId);
    }

    // ================================================================
    // SITE CREATION
    // ================================================================

    function handleSiteCreation(storedText) {
        if (!storedText) return;
        const simId = GM_getValue('simId', '');
        const fields = extractAllFields(storedText);
        const siteFields = fields.site;
        if (!siteFields?.name || !siteFields?.address || !siteFields?.city) {
            if (simId) scheduleReferenceFill(simId);
            return;
        }
        let filled = false;
        const doFill = async () => {
            if (filled) return;
            const nameInp = document.querySelector('input[placeholder="Enter a site name"]');
            const addrInp = document.querySelector('input[placeholder="Enter a street address"]');
            const cityInp = document.querySelector("#a-page > div.a-section.main > form.site.create.active > div:nth-child(3) > div.a-row.indent.editDataGroup > div:nth-child(1) > fieldset:nth-child(2) > input") || document.querySelector('input[placeholder="Enter a city"]');
            const factory = findByXpath("//button[normalize-space(text())='Factory']");
            if (factory) factory.click();
            if (nameInp && addrInp && cityInp) {
                filled = true;
                setNativeValue(nameInp, siteFields.name);
                setNativeValue(addrInp, siteFields.address);
                setNativeValue(cityInp, siteFields.city);
                await delay(400);
                if (siteFields.state && siteFields.state.toLowerCase() !== (siteFields.country || '').toLowerCase()) {
                    const stateInp = document.querySelector('input[placeholder="Enter a state/province"]');
                    if (stateInp) setNativeValue(stateInp, siteFields.state);
                }
                if (siteFields.postalCode) {
                    const zipInp = document.querySelector('input[placeholder="Enter a postal/zip code"]');
                    if (zipInp) setNativeValue(zipInp, siteFields.postalCode);
                }
                if (siteFields.country) { await delay(800); await fillCountryDropdown(null, siteFields.country); }
                if (simId) { await delay(800); await fillReferenceSection(simId); }
            }
        };
        const observer = new MutationObserver(() => { doFill(); });
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => { observer.disconnect(); doFill(); }, 3000);
    }

    // ================================================================
    // COMPANY CREATION
    // ================================================================

    function handleCompanyCreation() {
        const storedText = GM_getValue('markdownText', '');
        const simId = GM_getValue('simId', '');
        const fields = extractAllFields(storedText);
        const companyFields = fields.company;
        if (!companyFields?.name || !companyFields?.address || !companyFields?.city) return;

        setTimeout(() => {
            const createBtn = findByXpath("//*[@id='createSite']/span/span/span");
            if (!createBtn) return;
            createBtn.click();
            setTimeout(() => {
                const ddOpt = findByXpath("//*[@id='dropdown1_1']");
                if (!ddOpt) return;
                ddOpt.click();
                setTimeout(async () => {
                    await delay(500);
                    const companyForm = document.querySelector('form.company.create') || document.querySelector('form.company.create.active');
                    const modal = companyForm?.closest('.a-popover-wrapper') || companyForm?.closest('.a-popover') || document.querySelector('.a-popover-wrapper:not(.a-popover-hidden)') || document.querySelector('[role="dialog"]');
                    const searchContext = modal || companyForm || document;

                    const nameInp = searchContext.querySelector('input[placeholder="Enter a company name"]') || document.querySelector('input[placeholder="Enter a company name"]');
                    const addrInps = searchContext.querySelectorAll('input[placeholder="Enter a street address"]');
                    const addrInp = addrInps.length > 0 ? addrInps[addrInps.length - 1] : document.querySelectorAll('input[placeholder="Enter a street address"]')[1] || document.querySelector('input[placeholder="Enter a street address"]');
                    const cityInps = searchContext.querySelectorAll('input[placeholder="Enter a city"]');
                    const cityInp = cityInps.length > 0 ? cityInps[cityInps.length - 1] : document.querySelectorAll('input[placeholder="Enter a city"]')[2] || document.querySelector('input[placeholder="Enter a city"]');

                    if (nameInp) setNativeValue(nameInp, companyFields.name);
                    if (addrInp) setNativeValue(addrInp, companyFields.address);
                    if (cityInp) setNativeValue(cityInp, companyFields.city);

                    if (companyFields.state && companyFields.state.toLowerCase() !== (companyFields.country || '').toLowerCase()) {
                        const stateInps = searchContext.querySelectorAll('input[placeholder="Enter a state/province"]');
                        const stateInp = stateInps.length > 0 ? stateInps[stateInps.length - 1] : document.querySelectorAll('input[placeholder="Enter a state/province"]')[document.querySelectorAll('input[placeholder="Enter a state/province"]').length - 1];
                        if (stateInp) setNativeValue(stateInp, companyFields.state);
                    }
                    if (companyFields.postalCode) {
                        const zipInps = searchContext.querySelectorAll('input[placeholder="Enter a postal/zip code"]');
                        const zipInp = zipInps.length > 0 ? zipInps[zipInps.length - 1] : document.querySelectorAll('input[placeholder="Enter a postal/zip code"]')[document.querySelectorAll('input[placeholder="Enter a postal/zip code"]').length - 1];
                        if (zipInp) setNativeValue(zipInp, companyFields.postalCode);
                    }
                    if (companyFields.country) { await delay(800); await fillCountryDropdown(modal || searchContext, companyFields.country); }
                    if (simId) { await delay(800); await fillReferenceSection(simId); }
                }, 1500);
            }, 600);
        }, 1500);
    }

    // ================================================================
    // CONTACT EXTRACTION
    // ================================================================

    function extractContacts(text) {
        const contacts = { internal: {}, siteExternal: [], companyExternal: [], contactsAreCommon: false, addressIsCommon: false };
        if (/Is the Site\/Facility contact the same with HQ\/Company\/Supplier\?\s*Yes/i.test(text) || /contacts?\s*(?:are\s*)?common/i.test(text)) contacts.contactsAreCommon = true;
        if (/Is the Company\/HQ\/Supplier and Site\/Facility at the same location\?\s*Yes/i.test(text) || /same location.*yes/i.test(text)) contacts.addressIsCommon = true;

        const internalLines = text.split('\n');
        const roleMappings = [
            { key: 'amazonsourcingmanager', pattern: /(?:Amazon\s*)?Sourcing\s*Manager\s*[:：\-]\s*(.+)/i },
            { key: 'amazonlinemanager', pattern: /(?:Amazon\s*)?Line\s*Manager\s*[:：\-]\s*(.+)/i },
            { key: 'amazonvendormanager', pattern: /(?:Amazon\s*)?Vendor\s*Manager\s*[:：\-]\s*(.+)/i },
            { key: 'amazonsupplylinemanager', pattern: /(?:Amazon\s*)?Supply\s*(?:Line\s*)?Manager\s*[:：\-]\s*(.+)/i }
        ];
        for (const line of internalLines) {
            const trimmedLine = line.trim();
            if (!trimmedLine) continue;
            for (const { key, pattern } of roleMappings) {
                if (contacts.internal[key]) continue;
                const match = trimmedLine.match(pattern);
                if (match && match[1]) {
                    let rawValue = match[1].trim();
                    if (!rawValue || rawValue === '-' || rawValue.toLowerCase() === 'n/a' || rawValue.toLowerCase() === 'none') continue;
                    let login = rawValue.replace(/@amazon\.com$/i, '').trim().toLowerCase().replace(/\s*@.*$/i, '').replace(/[,;.\s]+$/, '');
                    if (login && login.length >= 2 && login.length <= 30 && /^[a-z][a-z0-9._-]*$/.test(login)) contacts.internal[key] = login;
                }
            }
        }

        const siteContactBlock = text.match(/site\s*(?:level\s*)?(?:external\s*)?contacts?[:\s]*([\s\S]*?)(?=company\s*(?:level\s*)?(?:external\s*)?contacts?|$)/i);
        if (siteContactBlock) contacts.siteExternal = parseExternalBlock(siteContactBlock[1]);
        const companyContactBlock = text.match(/company\s*(?:level\s*)?(?:external\s*)?contacts?[:\s]*([\s\S]*?)(?=site\s*(?:level\s*)?(?:external\s*)?contacts?|$)/i);
        if (companyContactBlock) contacts.companyExternal = parseExternalBlock(companyContactBlock[1]);

        if (contacts.siteExternal.length === 0 && contacts.companyExternal.length === 0) {
            const companySection = text.match(/=== Company Information ===([\s\S]*?)(?=\*\*|=== (?!Company)|$)/);
            if (companySection) {
                const block = companySection[1];
                const cn = block.match(/Contact:\s*(.+)/i), ce = block.match(/Email:\s*([^\s,]+@[^\s,]+)/i), cp = block.match(/Phone:\s*([+\d\s()-]+)/i);
                if (cn || ce) contacts.companyExternal.push({ name: cn ? cn[1].trim() : '', email: ce ? ce[1].trim() : '', phone: cp ? cp[1].trim() : '', function: 'Other' });
            }
            const siteSection = text.match(/=== Site Information ===([\s\S]*?)(?=\*\*|=== (?!Site)|$)/);
            if (siteSection) {
                const block = siteSection[1];
                const cn = block.match(/Contact:\s*(.+)/i), ce = block.match(/Email:\s*([^\s,]+@[^\s,]+)/i), cp = block.match(/Phone:\s*([+\d\s()-]+)/i);
                if (cn || ce) contacts.siteExternal.push({ name: cn ? cn[1].trim() : '', email: ce ? ce[1].trim() : '', phone: cp ? cp[1].trim() : '', function: 'Other' });
            }
        }

        if (contacts.siteExternal.length === 0 && contacts.companyExternal.length === 0) {
            const genericBlock = text.match(/external\s*contacts?[:\s]*([\s\S]*?)(?=internal|amazon\s*contacts?|$)/i);
            if (genericBlock) {
                const parsed = parseExternalBlock(genericBlock[1]);
                contacts.siteExternal = parsed;
                contacts.companyExternal = JSON.parse(JSON.stringify(parsed));
            }
        }

        if (contacts.contactsAreCommon) {
            if (contacts.siteExternal.length > 0 && contacts.companyExternal.length === 0) {
                contacts.companyExternal = JSON.parse(JSON.stringify(contacts.siteExternal));
            } else if (contacts.companyExternal.length > 0 && contacts.siteExternal.length === 0) {
                contacts.siteExternal = JSON.parse(JSON.stringify(contacts.companyExternal));
            } else if (contacts.siteExternal.length > 0 && contacts.companyExternal.length > 0) {
                const merged = mergeUniqueContacts(contacts.siteExternal, contacts.companyExternal);
                contacts.siteExternal = merged;
                contacts.companyExternal = JSON.parse(JSON.stringify(merged));
            }
        }

        contacts.siteExternal.forEach(c => { c.function = 'Other'; });
        contacts.companyExternal.forEach(c => { c.function = 'Other'; });
        return contacts;
    }

    function mergeUniqueContacts(listA, listB) {
        const seen = new Set();
        const merged = [];
        for (const c of [...listA, ...listB]) {
            const key = (c.name || '').toLowerCase() + '|' + (c.email || '').toLowerCase();
            if (!seen.has(key)) { seen.add(key); merged.push(c); }
        }
        return merged;
    }

    function parseExternalBlock(block) {
        const contacts = [];
        const entries = block.split(/(?:\n\s*\n|\n(?=\d+\.)|\n(?=name\s*:))/i);
        for (const entry of entries) {
            const nameMatch = entry.match(/name[:\s]*(.+)/i);
            const emailMatch = entry.match(/email[:\s]*([^\s,]+@[^\s,]+)/i);
            const phoneMatch = entry.match(/phone[:\s]*([+\d\s()-]+)/i);
            if (nameMatch || emailMatch) {
                contacts.push({
                    name: nameMatch ? nameMatch[1].trim() : '',
                    email: emailMatch ? emailMatch[1].trim() : '',
                    phone: phoneMatch ? phoneMatch[1].trim() : '',
                    function: 'Other'
                });
            }
        }
        return contacts;
    }

    // ================================================================
    // CONTACTS PREVIEW DIALOG
    // ================================================================

    function showContactsPreview(allContacts, pageContext) {
        return new Promise((resolve, reject) => {
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:99999;display:flex;align-items:center;justify-content:center;';
            const dialog = document.createElement('div');
            dialog.style.cssText = 'background:#fff;border-radius:12px;padding:24px;max-width:600px;width:90%;max-height:80vh;overflow-y:auto;font-family:Arial,sans-serif;box-shadow:0 8px 32px rgba(0,0,0,0.3);';

            const relevantExt = pageContext === 'site' ? allContacts.siteExternal : allContacts.companyExternal;
            const commonBadge = allContacts.contactsAreCommon
                ? '<span style="background:#2196F3;color:#fff;padding:2px 8px;border-radius:4px;font-size:11px;margin-left:8px;">COMMON</span>' : '';

            let html = `<h2 style="margin:0 0 16px;color:#232f3e;">${pageContext === 'site' ? '🏭 Site' : '🏢 Company'} Contacts ${commonBadge}</h2>`;
            if (allContacts.contactsAreCommon) {
                html += `<div style="background:#E3F2FD;border:1px solid #90CAF9;border-radius:6px;padding:8px 12px;margin-bottom:12px;font-size:13px;">ℹ️ Contacts are marked as <b>common</b> between Company and Site.</div>`;
            }

            html += '<h3 style="color:#0073bb;margin:12px 0 8px;">Internal Contacts</h3>';
            const roles = { amazonsourcingmanager: 'Sourcing Manager', amazonlinemanager: 'Line Manager', amazonvendormanager: 'Vendor Manager', amazonsupplylinemanager: 'Supply Line Manager' };
            for (const [key, label] of Object.entries(roles)) {
                const val = allContacts.internal[key] || '';
                const checked = val ? 'checked' : '';
                html += `<label style="display:flex;align-items:center;padding:4px 0;gap:8px;">
                    <input type="checkbox" data-role="${key}" ${checked} ${!val ? 'disabled' : ''}>
                    <span style="min-width:160px;font-weight:600;">${label}:</span>
                    <span>${val || '<i style="color:#999;">not found</i>'}</span>
                </label>`;
            }

            html += `<h3 style="color:#0073bb;margin:16px 0 8px;">External Contacts (${relevantExt.length})</h3>`;
            html += `<div style="background:#FFF8E1;border:1px solid #FFE082;border-radius:6px;padding:6px 10px;margin-bottom:8px;font-size:11px;color:#795548;">ℹ️ Source = <b>"Sourcing team"</b> | Function = <b>"Other"</b> for all external contacts.</div>`;
            if (relevantExt.length === 0) {
                html += '<p style="color:#999;">No external contacts found for this level.</p>';
            } else {
                relevantExt.forEach((c, i) => {
                    html += `<label style="display:flex;align-items:flex-start;padding:6px 0;gap:8px;border-bottom:1px solid #eee;">
                        <input type="checkbox" data-ext-index="${i}" checked>
                        <div><div style="font-weight:600;">${c.name || 'Unknown'}</div>
                        <div style="font-size:12px;color:#666;">${c.email || ''} ${c.phone ? '| ' + c.phone : ''}</div>
                        <div style="font-size:11px;color:#888;">Source: Sourcing team | Function: Other</div></div>
                    </label>`;
                });
            }

            html += `<div style="display:flex;gap:12px;margin-top:20px;justify-content:flex-end;">
                <button id="cpCancel" style="padding:8px 20px;border:1px solid #ccc;border-radius:6px;background:#fff;cursor:pointer;">Cancel</button>
                <button id="cpImport" style="padding:8px 20px;border:none;border-radius:6px;background:#FF9900;color:#fff;font-weight:700;cursor:pointer;">Import Selected</button>
            </div>`;

            dialog.innerHTML = html;
            overlay.appendChild(dialog);
            document.body.appendChild(overlay);

            dialog.querySelector('#cpCancel').onclick = () => { document.body.removeChild(overlay); reject('cancelled'); };
            dialog.querySelector('#cpImport').onclick = () => {
                const selected = { internal: {}, external: [] };
                for (const cb of dialog.querySelectorAll('input[data-role]')) {
                    if (cb.checked) selected.internal[cb.dataset.role] = allContacts.internal[cb.dataset.role];
                }
                for (const cb of dialog.querySelectorAll('input[data-ext-index]')) {
                    if (cb.checked) selected.external.push(relevantExt[parseInt(cb.dataset.extIndex)]);
                }
                document.body.removeChild(overlay);
                resolve(selected);
            };
        });
    }

    // ================================================================
    // CONTACT DROPDOWN FINDERS
    // ================================================================

    function findContactDropdownTrigger() {
        const pageContext = detectPageContext();
        if (pageContext === 'company') {
            let dd = findByXpath("//span[@id='createCompanyContactDropdown']//span[@class='a-button-text a-declarative']");
            if (dd) return dd;
            dd = document.querySelector('#createCompanyContactDropdown .a-button-text');
            if (dd) return dd;
        }
        if (pageContext === 'site') {
            let dd = findByXpath("//span[@id='createSiteContactDropdown']//span[@class='a-button-text a-declarative']");
            if (dd) return dd;
            dd = document.querySelector('#createSiteContactDropdown .a-button-text');
            if (dd) return dd;
        }
        let dd = findByXpath("//span[contains(@id,'ContactDropdown')]//span[@class='a-button-text a-declarative']");
        if (dd) return dd;
        dd = findByXpath("//span[contains(@id,'createContact') or contains(@id,'CreateContact')]//span[contains(@class,'a-button-text')]");
        if (dd) return dd;
        const allButtons = document.querySelectorAll('span.a-button-text, button, input[type="button"]');
        for (const btn of allButtons) {
            const txt = (btn.textContent || btn.value || '').trim().toLowerCase();
            if (txt.includes('add contact') || txt.includes('create contact')) return btn;
        }
        return null;
    }

    function findExternalContactOption() {
        const allLinks = document.querySelectorAll('a');
        for (const a of allLinks) {
            const txt = a.textContent.trim().toLowerCase();
            if (txt === 'external contact' || txt === 'external') return a;
        }
        const idPatterns = ["createExternalSiteContactDropdownOption", "createExternalCompanyContactDropdownOption"];
        for (const id of idPatterns) {
            const li = document.getElementById(id);
            if (li) { const a = li.querySelector('a'); if (a) return a; return li; }
        }
        const xpaths = [
            "//a[normalize-space()='External contact']",
            "//a[contains(translate(text(),'EXTERNAL','external'),'external contact')]",
            "//li[contains(@id,'External')]//a", "//li[contains(@id,'external')]//a",
            "(//ul[contains(@class,'dropdown')]//a)[2]", "(//ul[@role='menu']//a)[2]",
        ];
        for (const xp of xpaths) { const el = findByXpath(xp); if (el) return el; }
        return null;
    }

    function findInternalContactOption() {
        const allLinks = document.querySelectorAll('a');
        for (const a of allLinks) {
            const txt = a.textContent.trim().toLowerCase();
            if (txt === 'internal contact' || txt === 'internal') return a;
        }
        const idPatterns = ["createInternalSiteContactDropdownOption", "createInternalCompanyContactDropdownOption"];
        for (const id of idPatterns) {
            const li = document.getElementById(id);
            if (li) { const a = li.querySelector('a'); if (a) return a; return li; }
        }
        const xpaths = [
            "//a[normalize-space()='Internal contact']",
            "//a[contains(translate(text(),'INTERNAL','internal'),'internal contact')]",
            "//li[contains(@id,'Internal')]//a", "//li[contains(@id,'internal')]//a",
            "(//ul[contains(@class,'dropdown')]//a)[1]", "(//ul[@role='menu']//a)[1]",
        ];
        for (const xp of xpaths) { const el = findByXpath(xp); if (el) return el; }
        return null;
    }

    function findActiveContactForm(type) {
        const selectors = [`form.create.${type}.active`, `form.${type}.active`, `form[class*='${type}'][class*='active']`, 'form.create.active'];
        for (const sel of selectors) { const form = document.querySelector(sel); if (form) return form; }
        const popovers = document.querySelectorAll('.a-popover-wrapper:not(.a-popover-hidden), .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            const form = pop.querySelector(`form.${type}, form.create, form`);
            if (form) return form;
        }
        const headers = document.querySelectorAll('h4, h3, h2, .modal-title');
        for (const h of headers) {
            if (h.textContent.trim().toLowerCase().includes('create contact')) {
                const parentForm = h.closest('form');
                if (parentForm) return parentForm;
                const modal = h.closest('.a-popover-wrapper, .modal, [role="dialog"], .a-popover');
                if (modal) return modal;
            }
        }
        return null;
    }

    // ================================================================
    // ADD INTERNAL CONTACT
    // ================================================================

    async function addInternalContact(functionName, login) {
        console.log(`\n=== Adding internal: ${functionName} → ${login} ===`);
        const dd = findContactDropdownTrigger();
        if (!dd) throw new Error('Contact dropdown not found');
        dd.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); dd.click(); await delay(800);

        const intOpt = findInternalContactOption();
        if (!intOpt) throw new Error('Internal contact option not found');
        intOpt.click(); await delay(1500);

        const activeForm = findActiveContactForm('internal');
        const funcDD = findVisibleFunctionDropdown(activeForm, 'Choose a function');
        if (funcDD) {
            funcDD.scrollIntoView({ behavior: 'smooth', block: 'center' });
            await delay(300); funcDD.click();
            funcDD.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            await delay(800); funcDD.click(); await delay(800);

            let searchField = await waitForSelect2Search();
            if (searchField) {
                searchField.focus(); searchField.value = functionName;
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(600);
                if (!selectMatchingOption(functionName)) {
                    const fb = document.querySelector('.select2-results__option--highlighted') || document.querySelector('.select2-results__option:not(.select2-results__message)');
                    if (fb) { fb.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); fb.click(); }
                }
            }
        }
        await delay(800);

        const loginField = findByXpath("//input[@title='Logins and aliases can only contain lowercase letters, numbers, and dashes']");
        let loginInp = loginField;
        if (!loginInp && activeForm) loginInp = activeForm.querySelector('input[title*="Logins"]') || activeForm.querySelector('input[placeholder*="login" i]') || activeForm.querySelector('input[type="text"]:not(.select2-search__field)');
        if (!loginInp) throw new Error('Login field not found');
        loginInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); setNativeValue(loginInp, login); await delay(500);

        const simId = GM_getValue('simId', '');
        if (simId) await fillReferenceSection(simId);

        const submitBtn = findSubmitButton(activeForm, 'internal');
        if (!submitBtn) throw new Error('Submit button not found');
        submitBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); submitBtn.click(); await delay(2500);
        console.log(`✅ Added internal: ${functionName}\n`);
    }

    // ================================================================
    // ADD EXTERNAL CONTACT
    // ================================================================

    async function addExternalContact(contact) {
        console.log('\n=== Adding external:', contact.name, '===');
        const dd = findContactDropdownTrigger();
        if (!dd) throw new Error('Contact dropdown not found');
        dd.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); dd.click(); await delay(1000);

        const extOpt = findExternalContactOption();
        if (!extOpt) throw new Error('External contact option not found');
        extOpt.click(); await delay(2000);

        let activeForm = null;
        for (let i = 0; i < 10; i++) { activeForm = findActiveContactForm('external'); if (activeForm) break; await delay(300); }

        await fillSourceField(activeForm);
        await delay(500);

        const heading = findByXpath("//h4[normalize-space(text())='Create Contact']");
        if (heading) { heading.click(); await delay(300); }

        if (contact.name) {
            const nameField = findFieldInContext(activeForm, 'Name', 'input');
            if (nameField) { setNativeValue(nameField, contact.name); await delay(400); }
        }

        await fillFunctionDropdown(activeForm, 'Other');
        await delay(400);

        if (contact.email) {
            const emailField = findFieldInContext(activeForm, 'Email', 'input');
            if (emailField) { setNativeValue(emailField, contact.email); await delay(400); }
        }
        if (contact.phone) {
            const phoneField = findFieldInContext(activeForm, 'Phone', 'input');
            if (phoneField) { setNativeValue(phoneField, contact.phone); await delay(400); }
        }

        const simId = GM_getValue('simId', '');
        if (simId) await fillReferenceSection(simId);

        await delay(500);
        const submitBtn = findSubmitButton(activeForm, 'external');
        if (!submitBtn) throw new Error('Submit button not found');
        submitBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); submitBtn.click(); await delay(2500);
        console.log('✅ Added external:', contact.name, '\n');
    }

    // ================================================================
    // HELPER: Find visible function dropdown
    // ================================================================

    function findVisibleFunctionDropdown(formContext, placeholderText) {
        const knownSelectors = [
            '#select2-function-0w-container',
            '[id^="select2-function"]',
            'span[id*="select2-function"][id*="container"]'
        ];
        for (const sel of knownSelectors) {
            const el = document.querySelector(sel);
            if (el) {
                const s2Sel = el.closest('.select2-selection') ||
                              el.closest('.select2-container')?.querySelector('.select2-selection');
                if (s2Sel && s2Sel.offsetParent !== null) return s2Sel;
            }
        }
        if (formContext) {
            const s2containers = formContext.querySelectorAll('.select2-container');
            for (const s2 of s2containers) {
                const rendered = s2.querySelector('.select2-selection__rendered, .select2-selection__placeholder');
                const txt = rendered?.textContent?.trim()?.toLowerCase() || '';
                if (txt.includes('choose a function') || txt.includes('function')) {
                    const sel = s2.querySelector('.select2-selection');
                    if (sel && sel.offsetParent !== null) return sel;
                }
            }
        }
        const allPlaceholders = document.querySelectorAll('.select2-selection__placeholder');
        for (const ph of allPlaceholders) {
            if (ph.textContent.trim().toLowerCase().includes('choose a function')) {
                const sel = ph.closest('.select2-selection');
                if (sel && sel.offsetParent !== null) return sel;
            }
        }
        return findByXpath(
            "(//span[@class='select2-selection__placeholder'][normalize-space()='Choose a function']" +
            "/ancestor::span[contains(@class, 'select2-selection')])[last()]"
        );
    }

    // ================================================================
    // HELPER: Find field by label in context
    // ================================================================

    function findFieldInContext(formContext, labelText, fieldType) {
        const root = formContext || document;
        const labels = root.querySelectorAll('label');
        for (const label of labels) {
            if (label.textContent.trim().toLowerCase().startsWith(labelText.toLowerCase())) {
                if (label.htmlFor) { const field = document.getElementById(label.htmlFor); if (field) return field; }
                const parent = label.closest('fieldset') || label.closest('div') || label.parentElement;
                if (parent) { const inp = parent.querySelector(`${fieldType}:not(.select2-search__field):not([type="hidden"])`); if (inp) return inp; }
                let next = label.nextElementSibling;
                for (let i = 0; i < 3 && next; i++) {
                    if (next.tagName === fieldType.toUpperCase()) return next;
                    const child = next.querySelector(fieldType); if (child) return child;
                    next = next.nextElementSibling;
                }
            }
        }
        const xpaths = [
            `(//label[normalize-space(text())='${labelText}']/following::${fieldType})[1]`,
            `(//label[contains(text(),'${labelText}')]/following::${fieldType})[1]`,
        ];
        for (const xp of xpaths) { const el = findByXpath(xp); if (el && !el.classList.contains('select2-search__field')) return el; }
        if (formContext) {
            const allInputs = formContext.querySelectorAll(`${fieldType}:not(.select2-search__field):not([type="hidden"]):not([type="submit"])`);
            const fieldIndex = { 'Source': 0, 'Name': 1, 'Function': -1, 'Title': 2, 'Email': 3, 'Phone': 4 };
            const idx = fieldIndex[labelText];
            if (idx !== undefined && idx >= 0 && idx < allInputs.length) return allInputs[idx];
        }
        return null;
    }

    // ================================================================
    // HELPER: Fill Source field
    // ================================================================

    async function fillSourceField(formContext) {
        let clickTarget = null;
        if (formContext) {
            const s2containers = formContext.querySelectorAll('.select2-container');
            for (const s2 of s2containers) {
                const rendered = s2.querySelector('.select2-selection__rendered, .select2-selection__placeholder');
                const txt = rendered?.textContent?.trim()?.toLowerCase() || '';
                if (txt.includes('select source') || txt.includes('source') || txt.includes('choose a source')) {
                    clickTarget = s2.querySelector('.select2-selection') || s2; break;
                }
            }
        }
        if (!clickTarget) {
            const labels = (formContext || document).querySelectorAll('label');
            for (const label of labels) {
                if (label.textContent.trim().toLowerCase().includes('source')) {
                    const parent = label.closest('fieldset') || label.closest('div') || label.parentElement;
                    if (parent) { const s2 = parent.querySelector('.select2-container'); if (s2) { clickTarget = s2.querySelector('.select2-selection') || s2; } }
                    break;
                }
            }
        }
        if (!clickTarget) {
            const allRendered = document.querySelectorAll('.select2-selection__rendered');
            for (const r of allRendered) {
                if (r.textContent.trim().toLowerCase().includes('select source') && r.offsetParent !== null) { clickTarget = r.closest('.select2-selection') || r; break; }
            }
        }
        if (!clickTarget && formContext) {
            const firstS2 = formContext.querySelector('.select2-container .select2-selection');
            if (firstS2 && firstS2.offsetParent !== null) clickTarget = firstS2;
        }

        if (clickTarget) {
            clickTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
            await delay(200); clickTarget.click(); await delay(1000);
            let searchField = await waitForSelect2Search();
            if (searchField) {
                searchField.focus(); searchField.value = 'Sourcing team';
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(800);
                if (!selectMatchingOption('Sourcing team')) {
                    searchField.value = 'Sourcing';
                    searchField.dispatchEvent(new Event('input', { bubbles: true }));
                    searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                    await delay(800);
                    if (!selectMatchingOption('Sourcing team')) {
                        const allOpts = document.querySelectorAll('.select2-results__option');
                        for (const opt of allOpts) {
                            if (opt.textContent.trim().toLowerCase().includes('sourcing')) {
                                opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); break;
                            }
                        }
                    }
                }
                if (document.querySelector('.select2-container--open')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
            }
            await delay(500);
        } else {
            const $j = getPageJQuery();
            if ($j && formContext) {
                const selects = formContext.querySelectorAll('select');
                for (const sel of selects) {
                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase().includes('sourcing team') || opt.textContent.trim().toLowerCase().includes('sourcing')) {
                            sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
                            try { $j(sel).val(opt.value).trigger('change').trigger('change.select2'); } catch (e) {} return;
                        }
                    }
                }
            }
        }
    }

    // ================================================================
    // HELPER: Fill Function dropdown
    // ================================================================

    async function fillFunctionDropdown(formContext, mappedFunc) {
        console.log('🔧 fillFunctionDropdown called with:', mappedFunc);

        const progResult = await tryProgrammaticFunctionSelect(formContext, mappedFunc);
        if (progResult) return;

        let funcDD = findSelect2ByNearbyLabel(formContext, 'function');
        if (!funcDD) funcDD = findSelect2ByPlaceholderText(formContext, 'choose a function');

        if (!funcDD) {
            const knownSelectors = ['#select2-function-0w-container', '[id^="select2-function"]', 'span[id*="select2-function"][id*="container"]'];
            for (const sel of knownSelectors) {
                const el = document.querySelector(sel);
                if (el && el.offsetParent !== null) {
                    funcDD = el.closest('.select2-selection') || el.closest('.select2-container')?.querySelector('.select2-selection');
                    if (funcDD) break;
                }
            }
        }

        if (!funcDD && formContext) {
            const allS2 = formContext.querySelectorAll('.select2-container');
            if (allS2.length >= 2) {
                const sel = allS2[1].querySelector('.select2-selection');
                if (sel && sel.offsetParent !== null) funcDD = sel;
            }
        }

        if (!funcDD) {
            const popovers = document.querySelectorAll('.a-popover-wrapper:not(.a-popover-hidden), .a-popover:not(.a-popover-hidden), [role="dialog"]');
            for (const pop of popovers) {
                if (pop.offsetParent === null) continue;
                funcDD = findSelect2ByNearbyLabel(pop, 'function') || findSelect2ByPlaceholderText(pop, 'choose a function');
                if (funcDD) break;
                const allS2 = pop.querySelectorAll('.select2-container');
                if (allS2.length >= 2) {
                    const sel = allS2[1].querySelector('.select2-selection');
                    if (sel && sel.offsetParent !== null) { funcDD = sel; break; }
                }
            }
        }

        if (!funcDD) {
            for (let divIdx = 10; divIdx <= 30; divIdx++) {
                const xpath = `/html/body/div[${divIdx}]/div/div/div[2]/div/div[2]/form/div[2]/div[1]/fieldset[2]/span/span[1]/span[1]/span/span[2]`;
                const el = findByXpath(xpath);
                if (el && el.offsetParent !== null) {
                    funcDD = el.closest('.select2-selection') || el.closest('.select2-container')?.querySelector('.select2-selection') || el;
                    break;
                }
            }
        }

        if (!funcDD) { console.error('❌ Function dropdown not found by any strategy'); return; }

        console.log('🔧 Clicking function dropdown');
        funcDD.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); funcDD.click(); await delay(1200);

        let searchField = await waitForSelect2Search();
        if (!searchField) {
            funcDD.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            await delay(500); funcDD.click(); await delay(1200);
            searchField = await waitForSelect2Search();
        }

        if (searchField) {
            searchField.focus(); searchField.value = '';
            searchField.dispatchEvent(new Event('input', { bubbles: true }));
            await delay(200);

            for (const char of mappedFunc) {
                searchField.value += char;
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(80);
            }
            await delay(1000);

            if (!selectMatchingOption(mappedFunc)) {
                const altFunc = mappedFunc === 'Other' ? 'Others' : 'Other';
                searchField.value = altFunc;
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(1000);

                if (!selectMatchingOption(altFunc) && !selectMatchingOption(mappedFunc)) {
                    searchField.value = 'Oth';
                    searchField.dispatchEvent(new Event('input', { bubbles: true }));
                    searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                    await delay(1000);

                    const allOpts = document.querySelectorAll('.select2-results__option:not(.select2-results__message)');
                    let found = false;
                    for (const opt of allOpts) {
                        if (opt.textContent.trim().toLowerCase().includes('other')) {
                            opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); found = true; break;
                        }
                    }
                    if (!found && document.querySelector('.select2-container--open')) {
                        const first = document.querySelector('.select2-results__option:not(.select2-results__message)');
                        if (first) { first.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); first.click(); }
                    }
                }
            }

            if (document.querySelector('.select2-container--open')) {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
            }
        } else {
            await tryProgrammaticFunctionSelect(formContext, mappedFunc);
        }
        await delay(500);
    }

    // ================================================================
    // HELPER: Find Select2 by nearby label / placeholder
    // ================================================================

    function findSelect2ByNearbyLabel(context, labelText) {
        const root = context || document;
        const labels = root.querySelectorAll('label, legend');
        const lowerLabel = labelText.toLowerCase();

        for (const label of labels) {
            const txt = label.textContent.trim().toLowerCase();
            if (txt !== lowerLabel && txt !== lowerLabel + ' *' && txt !== lowerLabel + '*') continue;
            const parent = label.closest('fieldset') || label.closest('div') || label.parentElement;
            if (!parent) continue;
            const s2 = parent.querySelector('.select2-container .select2-selection');
            if (s2 && s2.offsetParent !== null) return s2;
            let next = parent.nextElementSibling || label.nextElementSibling;
            for (let i = 0; i < 3 && next; i++) {
                const s2next = next.querySelector?.('.select2-container .select2-selection') ||
                    (next.classList?.contains('select2-container') ? next.querySelector('.select2-selection') : null);
                if (s2next && s2next.offsetParent !== null) return s2next;
                next = next.nextElementSibling;
            }
        }
        return null;
    }

    function findSelect2ByPlaceholderText(context, placeholderText) {
        const root = context || document;
        const lowerPlaceholder = placeholderText.toLowerCase();
        const allRendered = root.querySelectorAll('.select2-selection__rendered, .select2-selection__placeholder');
        for (const r of allRendered) {
            const txt = r.textContent.trim().toLowerCase();
            if (txt.includes(lowerPlaceholder)) {
                const sel = r.closest('.select2-selection');
                if (sel && sel.offsetParent !== null) return sel;
            }
        }
        return null;
    }

    // ================================================================
    // HELPER: Programmatic function select
    // ================================================================

    async function tryProgrammaticFunctionSelect(formContext, mappedFunc) {
        const $j = getPageJQuery();
        const searchContexts = [];
        const popovers = document.querySelectorAll('.a-popover-wrapper:not(.a-popover-hidden), .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const p of popovers) { if (p.offsetParent !== null) searchContexts.push(p); }
        if (formContext) searchContexts.push(formContext);
        searchContexts.push(document);

        for (const ctx of searchContexts) {
            if (!ctx?.querySelectorAll) continue;
            const selects = ctx.querySelectorAll('select');
            for (const sel of selects) {
                let isFunctionSelect = false;
                const name = (sel.name || '').toLowerCase();
                const id = (sel.id || '').toLowerCase();
                if (name.includes('function') || id.includes('function')) isFunctionSelect = true;
                if (!isFunctionSelect) {
                    for (const opt of sel.options) {
                        if (opt.textContent.trim().toLowerCase().includes('choose a function')) { isFunctionSelect = true; break; }
                    }
                }
                if (!isFunctionSelect) {
                    const parent = sel.closest('fieldset') || sel.closest('div');
                    if (parent) {
                        const label = parent.querySelector('label');
                        if (label && label.textContent.trim().toLowerCase() === 'function') isFunctionSelect = true;
                    }
                }
                if (!isFunctionSelect) continue;

                let targetValue = null;
                const lowerFunc = mappedFunc.toLowerCase();
                for (const opt of sel.options) { if (opt.textContent.trim().toLowerCase() === lowerFunc) { targetValue = opt.value; break; } }
                if (!targetValue) { for (const opt of sel.options) { if (opt.textContent.trim().toLowerCase().includes(lowerFunc)) { targetValue = opt.value; break; } } }
                if (!targetValue) { for (const opt of sel.options) { const t = opt.textContent.trim().toLowerCase(); if (t === 'other' || t === 'others') { targetValue = opt.value; break; } } }

                if (targetValue) {
                    sel.value = targetValue;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    sel.dispatchEvent(new Event('input', { bubbles: true }));
                    if ($j) { try { $j(sel).val(targetValue).trigger('change').trigger('change.select2'); } catch (e) {} }
                    console.log('✅ Function set programmatically to:', mappedFunc);
                    return true;
                }
            }
        }
        return false;
    }

    // ================================================================
    // HELPER: Find submit button
    // ================================================================

    function findSubmitButton(formContext, type) {
        const selectors = [`form.create.${type}.active input[type='submit']`, `form[class*='${type}'][class*='active'] input[type='submit']`, `form.create.active input[type='submit']`];
        for (const sel of selectors) { const btn = document.querySelector(sel); if (btn && btn.offsetParent !== null) return btn; }
        if (formContext) {
            let btn = formContext.querySelector("input[type='submit']"); if (btn) return btn;
            btn = formContext.querySelector("button[type='submit']"); if (btn) return btn;
        }
        const allSubmits = document.querySelectorAll("input[type='submit'], button[type='submit']");
        for (const s of allSubmits) { if (s.offsetParent !== null) { const form = s.closest('form'); if (form && form.classList.contains('active')) return s; } }
        const xpaths = [`//form[contains(@class,'${type}') and contains(@class,'active')]//input[@type='submit']`, "//form[contains(@class,'create') and contains(@class,'active')]//input[@type='submit']"];
        for (const xp of xpaths) { const btn = findByXpath(xp); if (btn) return btn; }
        return null;
    }

    // ================================================================
    // SHARED: Wait for Select2 search / Select matching option
    // ================================================================

    async function waitForSelect2Search() {
        const xpaths = [
            "//span[@class='select2-search select2-search--dropdown']//input[@role='textbox']",
            "//input[@class='select2-search__field']",
            "//span[contains(@class,'select2-dropdown')]//input"
        ];
        let searchField = null;
        for (const xp of xpaths) { searchField = findByXpath(xp); if (searchField) break; }
        if (!searchField) searchField = document.querySelector('.select2-container--open .select2-search__field') || document.querySelector('.select2-dropdown .select2-search__field');
        if (!searchField) {
            for (let i = 0; i < 20; i++) {
                await delay(150);
                for (const xp of xpaths) { searchField = findByXpath(xp); if (searchField) break; }
                if (!searchField) searchField = document.querySelector('.select2-container--open .select2-search__field') || document.querySelector('.select2-dropdown .select2-search__field');
                if (searchField) break;
            }
        }
        return searchField;
    }

    function selectMatchingOption(text) {
        const options = document.querySelectorAll('.select2-results__option:not(.select2-results__message)');
        const textLower = text.toLowerCase().trim();

        for (const opt of options) {
            if (opt.textContent.trim().toLowerCase() === textLower) {
                opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true;
            }
        }
        for (const opt of options) {
            if (opt.textContent.trim().toLowerCase().startsWith(textLower)) {
                opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true;
            }
        }
        for (const opt of options) {
            if (textLower.startsWith(opt.textContent.trim().toLowerCase())) {
                opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true;
            }
        }
        const searchWords = textLower.split(/\s+/).filter(w => w.length > 1);
        if (searchWords.length > 1) {
            for (const opt of options) {
                const optText = opt.textContent.trim().toLowerCase();
                if (searchWords.every(word => optText.includes(word))) {
                    opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true;
                }
            }
        }
        for (const opt of options) {
            if (opt.textContent.trim().toLowerCase().includes(textLower)) {
                opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true;
            }
        }
        return false;
    }

    // ================================================================
    // CONTACT IMPORT ORCHESTRATOR
    // ================================================================

    async function importAllContacts() {
        const storedText = GM_getValue('markdownText', '');
        if (!storedText) { alert('No data found! Extract from SIM first.'); return; }
        const pageContext = detectPageContext();
        if (pageContext === 'unknown') { alert('Navigate to a site or company detail page first.'); return; }

        const allContacts = extractContacts(storedText);
        const relevantExt = pageContext === 'site' ? allContacts.siteExternal : allContacts.companyExternal;
        const total = Object.keys(allContacts.internal).length + relevantExt.length;
        if (total === 0) { alert(`No contacts for ${pageContext} level!`); return; }

        let selected;
        try { selected = await showContactsPreview(allContacts, pageContext); }
        catch (e) { return; }

        let intCount = 0, extCount = 0, errors = [];
        const roleMappings = { amazonsourcingmanager: 'Sourcing manager', amazonlinemanager: 'Line manager', amazonvendormanager: 'Vendor manager', amazonsupplylinemanager: 'Supply line manager' };

        for (const [key, funcName] of Object.entries(roleMappings)) {
            if (selected.internal[key]) {
                try { await addInternalContact(funcName, selected.internal[key]); intCount++; }
                catch (e) { errors.push(`Internal (${funcName}): ${e.message}`); }
            }
        }
        for (const contact of selected.external) {
            try { await addExternalContact(contact); extCount++; }
            catch (e) { errors.push(`External (${contact.name}): ${e.message}`); }
        }

        let msg = `${pageContext === 'site' ? 'Site' : 'Company'}-Level Import Done!\n\nInternal: ${intCount}\nExternal: ${extCount}`;
        if (errors.length > 0) msg += `\n\n⚠️ Errors (${errors.length}):\n` + errors.join('\n');
        alert(msg);
    }

    // ================================================================
    // REFERENCE SECTION
    // ================================================================

    function scheduleReferenceFill(simId) {
        const maxWait = 10000, start = Date.now();
        const interval = setInterval(() => {
            if (Date.now() - start > maxWait) { clearInterval(interval); return; }
            const refArea = document.querySelector('.referenceGroup') || document.querySelector('.updateReasonGroup') ||
                document.querySelector('form.create.active fieldset') || document.querySelector('input[placeholder="Enter a reference"]') ||
                document.querySelector('input[placeholder*="Enter notes about the reason"]') || findByXpath("//*[contains(text(),'Change Reference')]");
            if (refArea) { clearInterval(interval); fillReferenceSection(simId); }
        }, 400);
    }

    async function fillReferenceSection(simId) {
        await delay(1000);
        let refTypeOK = false;
        if (!refTypeOK) refTypeOK = await selectSIMTTViaInput5();
        if (!refTypeOK) refTypeOK = await fillRefType_CompanyModal();
        if (!refTypeOK) refTypeOK = await selectSIMTTViaSelect();
        if (!refTypeOK) refTypeOK = await selectSIMTTByClick();
        if (!refTypeOK) refTypeOK = await selectSIMTTBruteForce();
        await delay(500);

        let refValOK = false;
        const refValInput = findRefValueInput();
        if (refValInput) { setNativeValue(refValInput, simId); refValOK = true; }
        await delay(300);

        let notesOK = false;
        const notesInput = findChangeNotesInput();
        if (notesInput) { setNativeValue(notesInput, simId); notesOK = true; }

        return { refTypeOK, refValOK, notesOK };
    }

    async function selectSIMTTViaInput5() {
        for (let fi = 1; fi <= 6; fi++) {
            for (let fsi = 7; fsi <= 12; fsi++) {
                const xpath = `/html/body/div[1]/div[2]/form[${fi}]/fieldset[${fsi}]/div/div/div[1]/fieldset/div/input[5]`;
                const input5 = findByXpath(xpath);
                if (input5) { const success = await activateInput(input5); if (success) return true; }
            }
        }
        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden)');
        for (const pop of popovers) {
            const radioInputs = pop.querySelectorAll('input[type="radio"]');
            for (const inp of radioInputs) {
                const val = (inp.value || '').toUpperCase();
                if (val.includes('SIM') || val === 'SIM_TT') { const success = await activateInput(inp); if (success) return true; }
            }
        }
        const allInputs = document.querySelectorAll('form.create.active input');
        for (const inp of allInputs) {
            const val = (inp.value || '').toUpperCase();
            const name = (inp.name || '').toUpperCase();
            const id = (inp.id || '').toUpperCase();
            if (val.includes('SIM') || name.includes('SIM') || id.includes('SIM') || val === 'SIM_TT') { const success = await activateInput(inp); if (success) return true; }
        }
        const refInputs = document.querySelectorAll('input[name*="historyReferenceType"], input[name*="referenceType"]');
        for (const inp of refInputs) { if (inp.value.toUpperCase().includes('SIM')) { const success = await activateInput(inp); if (success) return true; } }
        return false;
    }

    async function activateInput(input) {
        const inputType = input.type.toLowerCase();
        if (inputType === 'radio') {
            input.checked = true;
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.dispatchEvent(new Event('click', { bubbles: true }));
            input.click();
            const label = document.querySelector(`label[for="${input.id}"]`);
            if (label) label.click();
            const $j = getPageJQuery();
            if ($j) { try { $j(input).prop('checked', true).trigger('change').trigger('click'); } catch (e) {} }
            return true;
        }
        if (inputType === 'hidden') {
            const parent = input.closest('div') || input.parentElement;
            if (parent) {
                const clickable = parent.querySelector('button, a, span.a-button-text, [role="button"]');
                if (clickable) { clickable.click(); return true; }
            }
            const siblingSelect = input.closest('fieldset')?.querySelector('select');
            if (siblingSelect) return setSIMTTOnSelect(siblingSelect);
            return false;
        }
        input.click();
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }

    async function fillRefType_CompanyModal() {
        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"], .a-modal-scroller');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            const selects = pop.querySelectorAll('select');
            for (const sel of selects) {
                for (const opt of sel.options) {
                    if (opt.textContent.trim().toLowerCase().includes('select a reference')) return await setSIMTTOnSelect(sel);
                }
            }
        }
        const allSelects = document.querySelectorAll('select');
        for (const sel of allSelects) {
            for (const opt of sel.options) {
                if (opt.textContent.trim().toLowerCase().includes('select a reference')) return await setSIMTTOnSelect(sel);
            }
        }
        const changeRefLabel = findByXpath("//*[contains(text(),'Change Reference')]");
        if (changeRefLabel) {
            const parent = changeRefLabel.closest('div') || changeRefLabel.closest('fieldset') || changeRefLabel.parentElement;
            if (parent) { const sel = parent.querySelector('select'); if (sel) return await setSIMTTOnSelect(sel); }
        }
        const companyRefXpaths = [
            "//form[contains(@class,'create')]//select[option[contains(text(),'Select a Reference')]]",
            "//form//select[option[contains(text(),'SIM')]]",
            "//*[contains(text(),'Change Reference')]/following::select[1]"
        ];
        for (const xp of companyRefXpaths) { const sel = findByXpath(xp); if (sel) return await setSIMTTOnSelect(sel); }
        for (const sel of allSelects) {
            for (const opt of sel.options) {
                const txt = opt.textContent.trim().toUpperCase();
                const val = (opt.value || '').toUpperCase();
                if (txt.includes('SIM') || val.includes('SIM')) return await setSIMTTOnSelect(sel);
            }
        }
        return false;
    }

    async function setSIMTTOnSelect(selectEl) {
        let targetVal = null, targetText = '';
        for (const opt of selectEl.options) { if (opt.textContent.trim() === 'SIM TT') { targetVal = opt.value; targetText = opt.textContent.trim(); break; } }
        if (targetVal === null) { for (const opt of selectEl.options) { if (opt.textContent.trim().toUpperCase().includes('SIM')) { targetVal = opt.value; targetText = opt.textContent.trim(); break; } } }
        if (targetVal === null) { for (const opt of selectEl.options) { if ((opt.value || '').toUpperCase().includes('SIM')) { targetVal = opt.value; targetText = opt.textContent.trim(); break; } } }
        if (targetVal === null) return false;
        selectEl.value = targetVal;
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
        selectEl.dispatchEvent(new Event('input', { bubbles: true }));
        const $j = getPageJQuery();
        if ($j) { try { $j(selectEl).val(targetVal).trigger('change').trigger('change.select2'); } catch (e) {} }
        return true;
    }

    async function selectSIMTTViaSelect() {
        const selectEl = document.querySelector('select[id*="historyReferenceType"]') || document.querySelector('.referenceDropdownWrap select') ||
            document.querySelector('.referenceGroup select') || document.querySelector('form.create.active .referenceGroup select') || document.querySelector('.updateReasonGroup select');
        if (!selectEl) return false;
        return await setSIMTTOnSelect(selectEl);
    }

    async function selectSIMTTByClick() {
        try {
            const rendered = document.querySelector('span[id*="select2-historyReferenceType"]');
            let clickTarget = rendered ? (rendered.closest('.select2-selection') || rendered.closest('.select2-container') || rendered) :
                (document.querySelector('.referenceDropdownWrap .select2-selection') || document.querySelector('.referenceGroup .select2-selection'));
            if (!clickTarget) {
                const allS2 = document.querySelectorAll('.select2-container .select2-selection');
                for (const s2 of allS2) { if (s2.closest('.referenceGroup') || s2.closest('.referenceDropdownWrap') || s2.closest('.updateReasonGroup')) { clickTarget = s2; break; } }
            }
            if (!clickTarget) {
                const allRendered = document.querySelectorAll('.select2-selection__rendered');
                for (const r of allRendered) { const txt = r.textContent.trim().toLowerCase(); if (txt.includes('select a reference') || txt.includes('reference t')) { clickTarget = r.closest('.select2-selection') || r; break; } }
            }
            if (!clickTarget) return false;
            clickTarget.click(); await delay(600);
            const allOpts = document.querySelectorAll('.select2-results__option');
            for (const opt of allOpts) { if (opt.textContent.trim() === 'SIM TT' || opt.textContent.trim().toUpperCase().includes('SIM')) { opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true; } }
            const search = document.querySelector('.select2-search__field');
            if (search) {
                search.focus(); search.value = 'SIM';
                search.dispatchEvent(new Event('input', { bubbles: true }));
                search.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(500);
                const filtered = document.querySelectorAll('.select2-results__option');
                for (const opt of filtered) { if (opt.textContent.trim().toUpperCase().includes('SIM')) { opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); return true; } }
            }
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
            return false;
        } catch (e) { return false; }
    }

    async function selectSIMTTBruteForce() {
        const simElements = [];
        const allElements = document.querySelectorAll('*');
        for (const el of allElements) {
            const id = (el.id || '').toUpperCase(), val = (el.value || '').toUpperCase(), name = (el.name || '').toUpperCase(), dataVal = (el.getAttribute('data-value') || '').toUpperCase();
            if (id.includes('SIM_TT') || val === 'SIM_TT' || name.includes('SIM_TT') || dataVal.includes('SIM_TT')) simElements.push(el);
        }
        if (simElements.length === 0) return false;
        for (const el of simElements) {
            if (el.tagName === 'INPUT') { const success = await activateInput(el); if (success) return true; }
            else if (el.tagName === 'OPTION') {
                const selectEl = el.closest('select');
                if (selectEl) { selectEl.value = el.value; selectEl.dispatchEvent(new Event('change', { bubbles: true })); return true; }
            } else { el.click(); await delay(200); return true; }
        }
        return false;
    }

    function findRefValueInput() {
        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            const inp = pop.querySelector('input[placeholder="Enter a reference"]') || pop.querySelector('input[placeholder*="Enter a reference"]');
            if (inp) return inp;
        }
        const byPlaceholder = document.querySelector('input[placeholder="Enter a reference"]') || document.querySelector('input[placeholder*="Enter a reference"]') || document.querySelector('input[placeholder*="enter a reference" i]');
        if (byPlaceholder) return byPlaceholder;
        const changeRefLabel = findByXpath("//*[contains(text(),'Change Reference')]");
        if (changeRefLabel) {
            const parent = changeRefLabel.closest('div') || changeRefLabel.parentElement;
            if (parent) { const inputs = parent.querySelectorAll('input[type="text"], input:not([type])'); for (const inp of inputs) { if (!inp.closest('select') && !inp.classList.contains('select2-search__field') && !inp.closest('.select2-container')) return inp; } }
        }
        for (let i = 1; i <= 6; i++) {
            let el = findByXpath(`/html/body/div[1]/div[2]/form[${i}]/div[3]/div[2]/div/div[2]/fieldset/input`); if (el) return el;
            el = findByXpath(`/html/body/div[1]/div[2]/form[${i}]/div[1]/div[3]/div/div[2]/fieldset/input`); if (el) return el;
        }
        for (let fi = 1; fi <= 6; fi++) { for (let fsi = 7; fsi <= 12; fsi++) { const el = findByXpath(`/html/body/div[1]/div[2]/form[${fi}]/fieldset[${fsi}]/div/div/div[2]/fieldset/input`); if (el) return el; } }
        for (const inp of document.querySelectorAll('form.create.active .referenceGroup input[type="text"], form.create.active .referenceGroup fieldset input')) {
            if (inp.closest('.referenceDropdownWrap') || inp.closest('.select2-container') || inp.classList.contains('select2-search__field')) continue; return inp;
        }
        for (const inp of document.querySelectorAll('.referenceGroup input[type="text"], .referenceGroup fieldset input')) {
            if (inp.closest('.referenceDropdownWrap') || inp.closest('.select2-container') || inp.classList.contains('select2-search__field')) continue; return inp;
        }
        return null;
    }

    function findChangeNotesInput() {
        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"], .a-modal-scroller');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            const inp = pop.querySelector('input[placeholder*="Enter notes about the reason"]') || pop.querySelector('input[placeholder*="reason for update"]') || pop.querySelector('input[placeholder*="up to 60 charac"]');
            if (inp) return inp;
            const labels = pop.querySelectorAll('*');
            for (const el of labels) {
                if (el.children.length < 3 && el.textContent.trim() === 'Change Notes') {
                    const parent = el.closest('fieldset') || el.closest('div') || el.parentElement;
                    if (parent) { const field = parent.querySelector('input[type="text"], input:not([type]), textarea'); if (field && !field.classList.contains('select2-search__field')) return field; }
                }
            }
        }
        for (let fi = 1; fi <= 6; fi++) {
            const el = findByXpath(`/html/body/div[1]/div[2]/form[${fi}]/div[3]/div[2]/div/div[2]/fieldset/input`); if (el) return el;
            const el2 = findByXpath(`/html/body/div[1]/div[2]/form[${fi}]/div[1]/div[3]/div/div[2]/fieldset/input`); if (el2) return el2;
        }
        const byPlaceholder = document.querySelector('input[placeholder*="Enter notes about the reason"]') || document.querySelector('input[placeholder*="reason for update"]') || document.querySelector('input[placeholder*="enter notes" i]') || document.querySelector('input[placeholder*="up to 60 charac"]');
        if (byPlaceholder) return byPlaceholder;
        const changeNotesLabel = findByXpath("//*[contains(text(),'Change Notes')]");
        if (changeNotesLabel) {
            const parent = changeNotesLabel.closest('div') || changeNotesLabel.parentElement;
            if (parent) { const inp = parent.querySelector('input[type="text"], input:not([type]), textarea'); if (inp) return inp; }
        }
        const columns = document.querySelectorAll('.updateReasonGroup .a-column.a-span6');
        if (columns.length >= 2) { const inp = columns[1].querySelector('input[type="text"], textarea'); if (inp) return inp; }
        const updateGroup = document.querySelector('.updateReasonGroup');
        if (updateGroup) {
            for (const inp of updateGroup.querySelectorAll('input[type="text"], textarea')) {
                if (inp.closest('.referenceGroup') || inp.closest('.referenceParent') || inp.closest('.select2-container') || inp.classList.contains('select2-search__field')) continue; return inp;
            }
        }
        return document.querySelector('input[name*="changeNote" i], textarea[name*="changeNote" i], input[name*="historyNotes" i], textarea[name*="historyNotes" i]');
    }

    // ================================================================
    // ADD BU
    // ================================================================

    async function clickAddBU() {
        const storedText = GM_getValue('markdownText', '');
        let addBUBtn = findByXpath('/html/body/div[1]/div[2]/div[5]/div/form/div[6]/div/span/span/input');
        if (!addBUBtn) {
            addBUBtn = document.querySelector('input[value*="Add BU" i]') ||
                document.querySelector('input[value*="Add Business" i]') ||
                findByXpath("//input[contains(@value,'Add BU')]") ||
                findByXpath("//input[contains(@value,'Add Business')]");
        }
        if (!addBUBtn) {
            const allBtns = document.querySelectorAll('button, input[type="button"], input[type="submit"], a');
            for (const b of allBtns) {
                const txt = (b.value || b.textContent || '').toLowerCase();
                if (txt.includes('add bu') || txt.includes('add business unit')) { addBUBtn = b; break; }
            }
        }
        if (!addBUBtn) { alert('Could not find Add BU button!'); return false; }

        addBUBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300);
        addBUBtn.click();

        let buModal = null;
        for (let i = 0; i < 20; i++) { await delay(300); buModal = findBUModal(); if (buModal) break; }
        if (!buModal) { alert('BU modal did not appear.'); return false; }
        await delay(500);

        const fields = extractAllFields(storedText);
        let buName = fields.businessUnit;
        if (!buName) {
            buName = prompt('Business Unit not found. Please enter the BU name:');
            if (!buName?.trim()) return false;
            buName = buName.trim();
        }

        const productionStatus = extractProductionStatus(storedText);
        const strategicSupplier = extractStrategicSupplier(storedText);
        const simId = GM_getValue('simId', '');

        console.log('📦 BU:', buName, '| Status:', productionStatus, '| Strategic:', strategicSupplier);

        const buSearchTerm = buName.trim();
        await fillBUDropdown(buModal, buName, buSearchTerm);
        await delay(500);

        await selectBUProductionStatus(buModal, productionStatus);
        await delay(500);

        await selectBUStrategicSupplier(buModal, strategicSupplier);
        await delay(500);

        if (simId) {
            await fillBUReferenceSection(buModal, simId);
            await delay(500);
        }

        await clickBUSaveButton(buModal);
        return true;
    }

    function findBUModal() {
        const headers = document.querySelectorAll('h4, h3, h2, .modal-title, .a-popover-header-text');
        for (const h of headers) {
            if (h.textContent.trim().toLowerCase().includes('add business unit')) {
                const modal = h.closest('.a-popover-wrapper, .a-popover, .modal, [role="dialog"], .a-box') || h.parentElement?.parentElement;
                if (modal) return modal;
            }
        }
        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const p of popovers) {
            if (p.offsetParent !== null && p.querySelector('select, .select2-container')) {
                const text = p.textContent || '';
                if (text.includes('Business Unit') || text.includes('Production Status')) return p;
            }
        }
        return null;
    }

    // ================================================================
    // HELPER: Programmatic BU Select2
    // ================================================================

    async function tryProgrammaticBUSelect(modal, buName) {
        const $j = getPageJQuery();
        const searchContexts = [];
        if (modal) searchContexts.push(modal);
        const popovers = document.querySelectorAll('.a-popover-wrapper:not(.a-popover-hidden), [role="dialog"]');
        for (const p of popovers) { if (p.offsetParent !== null) searchContexts.push(p); }
        searchContexts.push(document);

        for (const ctx of searchContexts) {
            if (!ctx?.querySelector) continue;
            const nativeSelectors = [
                'select#businessUnitDropdown', 'select[name="businessUnitDropdown"]',
                'select[id*="businessUnit"]', 'select[name*="businessUnit"]'
            ];
            for (const ns of nativeSelectors) {
                const sel = ctx.querySelector(ns);
                if (!sel) continue;
                const bestMatch = findBestOptionMatch(sel.options, buName);
                if (bestMatch) {
                    sel.value = bestMatch.value;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    if ($j) { try { $j(sel).val(bestMatch.value).trigger('change').trigger('change.select2'); } catch (e) {} }
                    console.log('✅ BU set programmatically:', bestMatch.text, '(searched for:', buName, ')');
                    return true;
                }
            }
        }
        return false;
    }

    // ================================================================
    // Fill BU Dropdown
    // ================================================================

    async function fillBUDropdown(modal, buName, searchTerm) {
        console.log('🔧 fillBUDropdown:', buName);

        const programmaticResult = await tryProgrammaticBUSelect(modal, buName);
        if (programmaticResult) return;

        let clickTarget = null;

        const knownSelectors = ['#select2-businessUnitDropdown-container', '[id^="select2-businessUnit"]', 'span[id*="businessUnit"][id*="container"]'];
        const searchContexts = [modal, document].filter(Boolean);
        for (const ctx of searchContexts) {
            if (!ctx?.querySelector) continue;
            for (const sel of knownSelectors) {
                const el = ctx.querySelector(sel);
                if (el) {
                    clickTarget = el.closest('.select2-selection') || el.closest('.select2-container')?.querySelector('.select2-selection') || el;
                    if (clickTarget && clickTarget.offsetParent !== null) break;
                    clickTarget = null;
                }
            }
            if (clickTarget) break;
        }

        if (!clickTarget) {
            const nativeSelectors = ['select#businessUnitDropdown', 'select[name="businessUnitDropdown"]', 'select[id*="businessUnit"]', 'select[name*="businessUnit"]'];
            for (const ctx of searchContexts) {
                if (!ctx?.querySelector) continue;
                for (const ns of nativeSelectors) {
                    const nativeSel = ctx.querySelector(ns);
                    if (!nativeSel) continue;
                    const s2Container = nativeSel.nextElementSibling;
                    if (s2Container && s2Container.classList.contains('select2-container')) {
                        const s2Sel = s2Container.querySelector('.select2-selection');
                        if (s2Sel && s2Sel.offsetParent !== null) { clickTarget = s2Sel; break; }
                    }
                }
                if (clickTarget) break;
            }
        }

        if (!clickTarget) {
            clickTarget = findSelect2ByPlaceholderText(modal, 'choose a business unit') || findSelect2ByNearbyLabel(modal, 'business unit');
        }

        if (!clickTarget) {
            for (let divIdx = 10; divIdx <= 30; divIdx++) {
                const xpath = `/html/body/div[${divIdx}]/div/div/div[2]/div/div/form/div/div[1]/fieldset[1]/span/span[1]/span[1]/span/span[2]`;
                const el = findByXpath(xpath);
                if (el && el.offsetParent !== null) {
                    clickTarget = el.closest('.select2-selection') || el.closest('.select2-container')?.querySelector('.select2-selection') || el;
                    break;
                }
            }
        }

        if (!clickTarget && modal) {
            const selects = modal.querySelectorAll('select');
            for (const sel of selects) {
                let isBUSelect = false;
                for (const opt of sel.options) {
                    if (opt.textContent.trim().toLowerCase().includes('choose a business unit') || opt.textContent.trim().toLowerCase().includes('business unit')) { isBUSelect = true; break; }
                }
                if (!isBUSelect) continue;
                const bestMatch = findBestOptionMatch(sel.options, buName);
                if (bestMatch) {
                    sel.value = bestMatch.value;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    const $j = getPageJQuery();
                    if ($j) { try { $j(sel).val(bestMatch.value).trigger('change').trigger('change.select2'); } catch (e) {} }
                    console.log('✅ BU set via native select:', bestMatch.text);
                    return;
                }
                const nextSibling = sel.nextElementSibling;
                if (nextSibling && nextSibling.classList.contains('select2-container')) {
                    clickTarget = nextSibling.querySelector('.select2-selection') || nextSibling;
                }
                break;
            }
        }

        if (!clickTarget) { console.warn('❌ BU dropdown not found'); return; }

        console.log('🔧 Clicking BU dropdown');
        clickTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await delay(300); clickTarget.click(); await delay(1200);

        let searchField = await waitForSelect2Search();
        if (!searchField) {
            clickTarget.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            await delay(500); clickTarget.click(); await delay(1200);
            searchField = await waitForSelect2Search();
        }

        if (searchField) {
            searchField.focus(); searchField.value = '';
            searchField.dispatchEvent(new Event('input', { bubbles: true }));
            await delay(200);

            for (const char of buName) {
                searchField.value += char;
                searchField.dispatchEvent(new Event('input', { bubbles: true }));
                searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                await delay(60);
            }
            await delay(1500);

            const bestOpt = findBestVisibleOption(buName);
            if (bestOpt) {
                console.log('✅ Best scored match:', bestOpt.textContent.trim());
                bestOpt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); bestOpt.click();
            } else {
                const words = buName.trim().split(/\s+/);
                if (words.length > 2) {
                    const shorterName = words.slice(1).join(' ');
                    searchField.value = '';
                    searchField.dispatchEvent(new Event('input', { bubbles: true }));
                    await delay(300);
                    for (const char of shorterName) {
                        searchField.value += char;
                        searchField.dispatchEvent(new Event('input', { bubbles: true }));
                        searchField.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
                        await delay(60);
                    }
                    await delay(1500);
                    const bestOpt2 = findBestVisibleOption(buName);
                    if (bestOpt2) {
                        bestOpt2.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); bestOpt2.click();
                    }
                }
            }
        }

        if (document.querySelector('.select2-container--open')) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
        }
        await delay(400);
    }

    // ================================================================
    // HELPER: Scoring functions for BU matching
    // ================================================================

    function findBestVisibleOption(targetText) {
        const options = document.querySelectorAll('.select2-results__option:not(.select2-results__message)');
        if (options.length === 0) return null;

        const targetLower = targetText.toLowerCase().trim();
        const targetWords = targetLower.split(/\s+/);
        let bestOption = null, bestScore = -1;

        for (const opt of options) {
            const optText = opt.textContent.trim().toLowerCase();
            const optWords = optText.split(/\s+/);
            let score = 0;

            if (optText === targetLower) return opt;

            let matchedWords = 0;
            for (const tw of targetWords) { if (optWords.includes(tw)) { matchedWords++; score += 10; } }
            if (matchedWords === targetWords.length) score += 50;

            const targetLast = targetWords[targetWords.length - 1];
            const optLast = optWords[optWords.length - 1];
            if (targetLast === optLast) score += 20;

            const wordCountDiff = Math.abs(optWords.length - targetWords.length);
            score -= wordCountDiff * 15;
            if (optWords.length === targetWords.length) score += 10;
            if (optWords.length < targetWords.length) score -= (targetWords.length - optWords.length) * 10;

            if (score > bestScore) { bestScore = score; bestOption = opt; }
        }
        return bestScore > 0 ? bestOption : null;
    }

    function findBestOptionMatch(options, targetText) {
        const targetLower = targetText.toLowerCase().trim();
        const targetWords = targetLower.split(/\s+/);
        let bestOption = null, bestScore = -1;

        for (const opt of options) {
            const optText = opt.textContent.trim().toLowerCase();
            if (!optText || optText.includes('choose') || optText.includes('select')) continue;
            if (optText === targetLower) return { value: opt.value, text: opt.textContent.trim() };

            const optWords = optText.split(/\s+/);
            let score = 0, matchedWords = 0;
            for (const tw of targetWords) { if (optWords.includes(tw)) { matchedWords++; score += 10; } }
            if (matchedWords === targetWords.length) score += 50;
            const targetLast = targetWords[targetWords.length - 1];
            const optLast = optWords[optWords.length - 1];
            if (targetLast === optLast) score += 20;
            const wordCountDiff = Math.abs(optWords.length - targetWords.length);
            score -= wordCountDiff * 15;
            if (optWords.length === targetWords.length) score += 10;

            if (score > bestScore) { bestScore = score; bestOption = { value: opt.value, text: opt.textContent.trim() }; }
        }
        return bestScore > 0 ? bestOption : null;
    }

    // ================================================================
    // BU Production Status
    // ================================================================

    async function selectBUProductionStatus(modal, statusText) {
        if (!statusText) statusText = 'Active';
        const statusNameMap = {
            'active': 'ACTIVE', 'pre-production': 'PRE_PRODUCTION', 'pre production': 'PRE_PRODUCTION',
            'preproduction': 'PRE_PRODUCTION', 'inactive': 'INACTIVE', 'closed': 'CLOSED',
            'phasing out': 'PHASING_OUT', 'phasingout': 'PHASING_OUT',
        };
        const normalizedStatus = statusText.toLowerCase().trim();
        const buttonName = statusNameMap[normalizedStatus] || statusText.toUpperCase().replace(/[\s\-]+/g, '_');

        let btn = modal.querySelector(`button[name="${buttonName}"]`);
        if (btn) { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click(); const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true; }

        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            btn = pop.querySelector(`button[name="${buttonName}"]`);
            if (btn) { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click(); const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true; }
        }

        const allButtons = modal.querySelectorAll('button');
        for (const b of allButtons) {
            const btnText = b.textContent.trim().toLowerCase();
            if (btnText === normalizedStatus || btnText.replace(/[\s\-]+/g, '') === normalizedStatus.replace(/[\s\-]+/g, '')) {
                b.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); b.click();
                const ps = b.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
            }
        }

        const xpathVariants = [
            `//button[normalize-space()='${statusText}']`,
            `//button[normalize-space()='${statusText.charAt(0).toUpperCase() + statusText.slice(1).toLowerCase()}']`,
            `//button[contains(translate(normalize-space(),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'),'${normalizedStatus}')]`
        ];
        for (const xp of xpathVariants) {
            btn = findByXpath(xp);
            if (btn) { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click(); const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true; }
        }

        const labels = modal.querySelectorAll('label, legend, span, div');
        for (const lbl of labels) {
            if (lbl.children.length > 5) continue;
            const txt = lbl.textContent.trim().toLowerCase();
            if (txt.includes('production status') || txt === 'production status') {
                const parent = lbl.closest('fieldset') || lbl.closest('div') || lbl.parentElement;
                if (!parent) continue;
                const buttonGroup = parent.querySelector('[data-a-button-group], .a-button-group, ul') || parent.nextElementSibling;
                const searchArea = buttonGroup || parent;
                const btns = searchArea.querySelectorAll('button');
                for (const b of btns) {
                    const bText = b.textContent.trim().toLowerCase();
                    const bName = (b.name || '').toUpperCase();
                    if (bText === normalizedStatus || bName === buttonName || bText.replace(/[\s\-]+/g, '') === normalizedStatus.replace(/[\s\-]+/g, '')) {
                        b.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); b.click();
                        const ps = b.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
                    }
                }
            }
        }

        btn = document.querySelector(`button[name="${buttonName}"]`);
        if (btn && btn.offsetParent !== null) { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click(); const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true; }

        console.warn('❌ Could not select Production Status:', statusText);
        return false;
    }

    // ================================================================
    // BU Strategic Supplier
    // ================================================================

    async function selectBUStrategicSupplier(modal, value) {
        if (!value) value = 'No';
        const isYes = value.toLowerCase().trim() === 'yes';

        const strategicLabel = findByXpath("//label[normalize-space()='Strategic Supplier Site']");
        if (strategicLabel) {
            const parent = strategicLabel.closest('fieldset') || strategicLabel.closest('div') || strategicLabel.parentElement;
            if (parent) {
                const searchAreas = [parent, parent.parentElement, parent.nextElementSibling].filter(Boolean);
                for (const area of searchAreas) {
                    const btns = area.querySelectorAll('button');
                    for (const btn of btns) {
                        const btnText = btn.textContent.trim().toLowerCase();
                        if ((isYes && btnText === 'yes') || (!isYes && btnText === 'no')) {
                            btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click();
                            const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
                        }
                    }
                }
                const checkbox = parent.querySelector('input[type="checkbox"]');
                if (checkbox) {
                    if ((isYes && !checkbox.checked) || (!isYes && checkbox.checked)) { checkbox.click(); checkbox.dispatchEvent(new Event('change', { bubbles: true })); }
                    return true;
                }
            }
        }

        const allLabels = modal.querySelectorAll('label, legend, span, div');
        for (const lbl of allLabels) {
            if (lbl.children.length > 5) continue;
            const txt = lbl.textContent.trim().toLowerCase();
            if (txt.includes('strategic supplier') || txt === 'strategic supplier site') {
                const parent = lbl.closest('fieldset') || lbl.closest('div') || lbl.parentElement;
                if (!parent) continue;
                const searchAreas = [parent, parent.parentElement, parent.nextElementSibling].filter(Boolean);
                for (const area of searchAreas) {
                    const btns = area.querySelectorAll('button');
                    for (const btn of btns) {
                        const btnText = btn.textContent.trim().toLowerCase();
                        if ((isYes && btnText === 'yes') || (!isYes && btnText === 'no')) {
                            btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click();
                            const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
                        }
                    }
                }
            }
        }

        const popovers = document.querySelectorAll('.a-popover-wrapper, .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            const labels2 = pop.querySelectorAll('label, legend, span');
            for (const lbl of labels2) {
                if (lbl.children.length > 5) continue;
                if (!lbl.textContent.trim().toLowerCase().includes('strategic')) continue;
                const parent = lbl.closest('fieldset') || lbl.closest('div') || lbl.parentElement;
                if (!parent) continue;
                const searchAreas = [parent, parent.parentElement, parent.nextElementSibling].filter(Boolean);
                for (const area of searchAreas) {
                    const btns = area.querySelectorAll('button');
                    for (const btn of btns) {
                        const btnText = btn.textContent.trim().toLowerCase();
                        if ((isYes && btnText === 'yes') || (!isYes && btnText === 'no')) {
                            btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click();
                            const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
                        }
                    }
                }
            }
        }

        if (modal) {
            const buttonGroups = modal.querySelectorAll('[data-a-button-group], .a-button-group, ul.a-button-list');
            for (const group of buttonGroups) {
                const btns = group.querySelectorAll('button');
                const hasYes = [...btns].some(b => b.textContent.trim().toLowerCase() === 'yes');
                const hasNo = [...btns].some(b => b.textContent.trim().toLowerCase() === 'no');
                if (hasYes && hasNo) {
                    for (const btn of btns) {
                        const btnText = btn.textContent.trim().toLowerCase();
                        if ((isYes && btnText === 'yes') || (!isYes && btnText === 'no')) {
                            btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); btn.click();
                            const ps = btn.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
                        }
                    }
                }
            }
        }

        const allBtns = modal.querySelectorAll('button');
        const targetText = isYes ? 'yes' : 'no';
        let lastMatch = null;
        for (const btn of allBtns) { if (btn.textContent.trim().toLowerCase() === targetText) lastMatch = btn; }
        if (lastMatch) {
            lastMatch.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(200); lastMatch.click();
            const ps = lastMatch.closest('.a-button'); if (ps) { ps.classList.add('a-button-selected'); ps.click(); } return true;
        }

        console.warn('❌ Could not select Strategic Supplier:', value);
        return false;
    }

    // ================================================================
    // BU Reference Section Fill
    // ================================================================

    async function fillBUReferenceSection(modal, simId) {
        let refTypeSet = false;
        const selects = modal.querySelectorAll('select');
        for (const sel of selects) {
            let hasRef = false;
            for (const opt of sel.options) {
                if (opt.textContent.trim().toLowerCase().includes('select a reference') || opt.textContent.trim().toUpperCase().includes('SIM') || (opt.value || '').toUpperCase().includes('SIM')) { hasRef = true; break; }
            }
            if (hasRef) { const result = await setSIMTTOnSelect(sel); if (result) { refTypeSet = true; break; } }
        }
        if (!refTypeSet) {
            const radioInputs = modal.querySelectorAll('input[type="radio"]');
            for (const inp of radioInputs) {
                const val = (inp.value || '').toUpperCase();
                if (val.includes('SIM') || val === 'SIM_TT') {
                    inp.checked = true; inp.dispatchEvent(new Event('change', { bubbles: true })); inp.click();
                    const label = document.querySelector(`label[for="${inp.id}"]`); if (label) label.click();
                    refTypeSet = true; break;
                }
            }
        }
        if (!refTypeSet) {
            const s2containers = modal.querySelectorAll('.select2-container');
            for (const s2 of s2containers) {
                const rendered = s2.querySelector('.select2-selection__rendered, .select2-selection__placeholder');
                const txt = rendered?.textContent?.trim()?.toLowerCase() || '';
                if (txt.includes('select a reference') || txt.includes('reference t')) {
                    const ct = s2.querySelector('.select2-selection') || s2;
                    ct.click(); await delay(800);
                    const allOpts = document.querySelectorAll('.select2-results__option');
                    for (const opt of allOpts) {
                        if (opt.textContent.trim().toUpperCase().includes('SIM')) {
                            opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); opt.click(); refTypeSet = true; break;
                        }
                    }
                    if (!refTypeSet) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
                    await delay(300); break;
                }
            }
        }
        await delay(400);

        const refInput = modal.querySelector('input[placeholder="Enter a reference"]') || modal.querySelector('input[placeholder*="Enter a reference"]');
        if (refInput) { setNativeValue(refInput, simId); }
        else {
            const allEls = modal.querySelectorAll('*');
            for (const el of allEls) {
                if (el.children.length < 3 && el.textContent.trim().includes('Change Reference')) {
                    const parent = el.closest('div') || el.parentElement;
                    if (parent) {
                        const inputs = parent.querySelectorAll('input[type="text"], input:not([type])');
                        for (const inp of inputs) { if (!inp.classList.contains('select2-search__field') && !inp.closest('.select2-container')) { setNativeValue(inp, simId); break; } }
                    }
                    break;
                }
            }
        }
        await delay(400);

        const notesInput = modal.querySelector('input[placeholder*="Enter notes about the reason"]') || modal.querySelector('input[placeholder*="reason for update"]') || modal.querySelector('input[placeholder*="up to 60 charac"]');
        if (notesInput) { setNativeValue(notesInput, simId); }
        else {
            const allEls = modal.querySelectorAll('*');
            for (const el of allEls) {
                if (el.children.length < 3 && el.textContent.trim() === 'Change Notes') {
                    const parent = el.closest('fieldset') || el.closest('div') || el.parentElement;
                    if (parent) { const inp = parent.querySelector('input[type="text"], input:not([type]), textarea'); if (inp && !inp.classList.contains('select2-search__field')) { setNativeValue(inp, simId); break; } }
                    break;
                }
            }
        }
    }

    // ================================================================
    // BU Save Button
    // ================================================================

    async function clickBUSaveButton(modal) {
        let saveBtn = document.querySelector('input[aria-labelledby="businessUnitProfileSubmitButton-announce"]');
        if (!saveBtn) saveBtn = findByXpath("//input[@aria-labelledby='businessUnitProfileSubmitButton-announce']");
        if (!saveBtn) saveBtn = document.querySelector('input[aria-labelledby*="businessUnitProfile"][aria-labelledby*="Submit"]');
        if (!saveBtn) saveBtn = document.querySelector('input[id*="businessUnitProfileSubmit"]');

        if (saveBtn) { saveBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); saveBtn.click(); await delay(2000); return; }

        if (modal) {
            const submits = modal.querySelectorAll('input[type="submit"], input[type="button"]');
            for (const btn of submits) {
                const val = (btn.value || '').trim().toLowerCase();
                if (val === 'save' || val === 'submit') { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); btn.click(); await delay(2000); return; }
            }
            const anySubmit = modal.querySelector('input[type="submit"]');
            if (anySubmit) { anySubmit.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); anySubmit.click(); await delay(2000); return; }
        }

        const popovers = document.querySelectorAll('.a-popover-wrapper:not(.a-popover-hidden), .a-popover:not(.a-popover-hidden), [role="dialog"]');
        for (const pop of popovers) {
            if (pop.offsetParent === null) continue;
            saveBtn = pop.querySelector('input[aria-labelledby*="businessUnitProfile"]') || pop.querySelector('input[type="submit"]');
            if (saveBtn) { saveBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); saveBtn.click(); await delay(2000); return; }
        }

        const searchRoots = [modal, ...popovers, document].filter(Boolean);
        for (const root of searchRoots) {
            if (!root?.querySelectorAll) continue;
            const buttons = root.querySelectorAll('button, input[type="submit"], input[type="button"]');
            for (const btn of buttons) {
                const txt = (btn.value || btn.textContent || '').trim().toLowerCase();
                if ((txt === 'save' || txt === 'submit') && btn.offsetParent !== null) {
                    btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); btn.click(); await delay(2000); return;
                }
            }
        }

        for (let divIdx = 8; divIdx <= 30; divIdx++) {
            const xpath = `/html/body/div[${divIdx}]/div/div/div[2]/div/div/form/div/div[7]/span/span/input`;
            saveBtn = findByXpath(xpath);
            if (saveBtn) { saveBtn.scrollIntoView({ behavior: 'smooth', block: 'center' }); await delay(300); saveBtn.click(); await delay(2000); return; }
        }

        console.error('❌ Could not find BU save button');
        alert('Could not find Save button in BU modal. Please save manually.');
    }

    // ================================================================
    // COMPANY MODAL WATCHER
    // ================================================================

    function watchForCompanyModal() {
        const observer = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    const isCompanyForm = node.querySelector?.('input[placeholder="Enter a reference"]') ||
                        node.querySelector?.('h2, h3, h4, .modal-title')?.textContent?.includes('Create Company') ||
                        (node.textContent || '').includes('Change Reference');
                    if (isCompanyForm) {
                        const simId = GM_getValue('simId', '');
                        if (simId) setTimeout(() => fillReferenceSection(simId), 1000);
                    }
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    // ================================================================
    // FLOATING MENU — Rosebread UI
    // ================================================================

    function createFloatingMenu() {
        const existing = document.getElementById('sim-autofill-menu');
        if (existing) existing.remove();

        const menu = document.createElement('div');
        menu.id = 'sim-autofill-menu';
        menu.style.cssText = `position:fixed;bottom:20px;right:20px;z-index:99998;background:#232f3e;border-radius:12px;padding:12px;box-shadow:0 4px 20px rgba(0,0,0,0.3);font-family:Arial,sans-serif;display:flex;flex-direction:column;gap:6px;min-width:210px;`;

        const title = document.createElement('div');
        title.textContent = '⚡ RB Suite v4.2';
        title.style.cssText = 'color:#FF9900;font-weight:700;font-size:14px;text-align:center;padding-bottom:4px;border-bottom:1px solid #394e63;cursor:move;';
        menu.appendChild(title);
        makeDraggable(menu, title);

        const simId = GM_getValue('simId', '');
        const storedText = GM_getValue('markdownText', '');

        if (simId) {
            const idLabel = document.createElement('div');
            idLabel.textContent = `⭐ ${simId}`;
            idLabel.title = 'Click to copy SIM ID';
            idLabel.style.cssText = 'color:#ffcc00;font-size:12px;text-align:center;padding:2px 0;cursor:pointer;font-weight:bold;';
            idLabel.onclick = () => { navigator.clipboard.writeText(simId).then(() => { idLabel.textContent = '✅ Copied!'; setTimeout(() => { idLabel.textContent = `⭐ ${simId}`; }, 1500); }); };
            menu.appendChild(idLabel);
        }

        const pageContext = detectPageContext();
        const contextLabel = document.createElement('div');
        contextLabel.textContent = `📍 ${pageContext === 'site' ? 'Site' : pageContext === 'company' ? 'Company' : 'Unknown'} Page`;
        contextLabel.style.cssText = 'color:#6c9;font-size:10px;text-align:center;padding:0 0 2px;';
        menu.appendChild(contextLabel);

        if (storedText) {
            const fields = extractAllFields(storedText);
            const infoPanel = document.createElement('div');
            infoPanel.style.cssText = 'background:#394e63;border-radius:6px;padding:6px 8px;font-size:10px;color:#b0c4de;line-height:1.5;';
            const country = fields.company?.country || fields.site?.country || '';
            const bu = fields.businessUnit || '';
            const compName = fields.company?.name || '';
            const siteName = fields.site?.name || '';
            let infoHTML = '';
            if (compName) infoHTML += `<div>🏢 <b style="color:#fff;">${compName.substring(0, 25)}${compName.length > 25 ? '…' : ''}</b></div>`;
            if (siteName && siteName !== compName) infoHTML += `<div>🏭 <b style="color:#fff;">${siteName.substring(0, 25)}${siteName.length > 25 ? '…' : ''}</b></div>`;
            if (country) infoHTML += `<div>🌍 <span style="color:#90caf9;cursor:pointer;" id="simCopyCountry" title="Click to copy">${country}</span></div>`;
            if (bu) infoHTML += `<div>📦 <span style="color:#a5d6a7;cursor:pointer;" id="simCopyBU" title="Click to copy">${bu}</span></div>`;
            if (infoHTML) {
                infoPanel.innerHTML = infoHTML;
                menu.appendChild(infoPanel);
                setTimeout(() => {
                    const countryEl = document.getElementById('simCopyCountry');
                    if (countryEl) countryEl.onclick = () => { navigator.clipboard.writeText(country).then(() => { countryEl.textContent = '✅ Copied!'; setTimeout(() => { countryEl.textContent = country; }, 1500); }); };
                    const buEl = document.getElementById('simCopyBU');
                    if (buEl) buEl.onclick = () => { navigator.clipboard.writeText(bu).then(() => { buEl.textContent = '✅ Copied!'; setTimeout(() => { buEl.textContent = bu; }, 1500); }); };
                }, 100);
            }
        }

        const buttons = [
            { label: '📋 Import Contacts', action: importAllContacts, color: '#FF9900', tooltip: 'Import internal & external contacts' },
            { label: '➕ Add BU', action: clickAddBU, color: '#27ae60', tooltip: 'Add Business Unit' },
            { label: '🎯 RB to CCT', action: collectAuditDataForCCT, color: '#3498db', tooltip: 'Create CCT case from Rosebread' },
            { label: '📊 RB to Airtable', action: collectAuditDataForAirtable, color: '#9b59b6', tooltip: 'Export audit data to Airtable' },
            { label: '🗑️ Clear Data', action: () => {
                GM_deleteValue('markdownText'); GM_deleteValue('simId'); GM_deleteValue('creationType');
                alert('Stored SIM data cleared!'); createFloatingMenu();
            }, color: '#e74c3c', tooltip: 'Clear all stored SIM data' }
        ];

        for (const btnDef of buttons) {
            const el = document.createElement('button');
            el.textContent = btnDef.label;
            el.title = btnDef.tooltip || '';
            el.style.cssText = `padding:7px 10px;border:none;border-radius:6px;background:${btnDef.color};color:#fff;font-weight:600;font-size:11px;cursor:pointer;transition:all 0.15s;text-align:left;white-space:nowrap;`;
            el.onmouseenter = () => { el.style.opacity = '0.85'; el.style.transform = 'translateX(2px)'; };
            el.onmouseleave = () => { el.style.opacity = '1'; el.style.transform = 'translateX(0)'; };
            el.onclick = btnDef.action;
            menu.appendChild(el);
        }

        const minBtn = document.createElement('button');
        minBtn.textContent = '−';
        minBtn.style.cssText = `position:absolute;top:6px;right:8px;background:rgba(255,255,255,0.15);color:#fff;border:none;width:20px;height:20px;border-radius:50%;cursor:pointer;font-size:16px;line-height:18px;padding:0;`;
        let minimized = false;
        minBtn.onclick = () => {
            minimized = !minimized;
            Array.from(menu.children).forEach(child => { if (child !== title && child !== minBtn) child.style.display = minimized ? 'none' : ''; });
            minBtn.textContent = minimized ? '+' : '−';
            menu.style.minWidth = minimized ? '0' : '210px';
        };
        menu.appendChild(minBtn);
        document.body.appendChild(menu);

        try {
            const pos = JSON.parse(localStorage.getItem('simRBMenuPos'));
            if (pos) { menu.style.left = pos.left; menu.style.top = pos.top; menu.style.right = 'auto'; menu.style.bottom = 'auto'; }
        } catch (_) {}
        document.addEventListener('mouseup', () => {
            try { if (menu.style.left) localStorage.setItem('simRBMenuPos', JSON.stringify({ left: menu.style.left, top: menu.style.top })); } catch (_) {}
        });
    }

    // ================================================================
    // CCT FUNCTIONALITY
    // ================================================================

    function collectAuditDataForCCT() {
        const modal = createCCTConfirmationModal('Do you want to collect audit data and create a CCT case?', async () => {
            modal.style.display = 'none';
            try {
                const auditData = await extractAuditData();
                if (auditData.sourcingVendorManager) await enhanceWithPhonetoolData(auditData);
                await proceedWithCaseCreation(auditData);
            } catch (error) { alert('Error collecting data: ' + error.message); }
        });
        document.body.appendChild(modal);
    }

    function createCCTConfirmationModal(message, onConfirm) {
        const modal = document.createElement('div');
        modal.style.cssText = `display:block;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:white;color:#333;padding:30px;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.3);z-index:1000001;text-align:center;min-width:320px;`;
        const msgEl = document.createElement('p');
        msgEl.textContent = message;
        msgEl.style.cssText = 'margin-bottom:25px;font-size:16px;line-height:1.5;';
        const btnContainer = document.createElement('div');
        btnContainer.style.cssText = 'display:flex;gap:10px;justify-content:center;';
        const yesBtn = document.createElement('button');
        yesBtn.textContent = 'Yes';
        yesBtn.style.cssText = 'background:#007bff;color:white;border:none;padding:10px 24px;border-radius:6px;cursor:pointer;font-weight:600;font-size:14px;';
        yesBtn.onclick = onConfirm;
        const noBtn = document.createElement('button');
        noBtn.textContent = 'No';
        noBtn.style.cssText = 'background:#f0f0f0;color:#333;border:1px solid #ccc;padding:10px 24px;border-radius:6px;cursor:pointer;font-weight:600;font-size:14px;';
        noBtn.onclick = () => modal.remove();
        btnContainer.appendChild(yesBtn); btnContainer.appendChild(noBtn);
        modal.appendChild(msgEl); modal.appendChild(btnContainer);
        return modal;
    }

    function generateCaseTitle(auditData) {
        const prefix = auditData.isWWOps ? 'WWOps' : 'AMA Manufacturing';
        return `${prefix} - ${auditData.auditType} Order: ${auditData.auditId}| ${auditData.siteId} | ${auditData.siteName} | ${auditData.country}`;
    }

    async function extractAuditData() {
        const selectedOrganization = extractOrganizationFromDropdown();
        const { businessUnits, isWWOps } = extractBusinessUnitsFromPage();
        const auditData = {
            selectedOrganization, siteId: extractFromPage('siteId'), auditId: extractFromPage('auditId'),
            companyName: extractFromPage('companyName'), country: extractFromPage('country'),
            auditType: extractFromPage('auditType'), scheduleType: extractFromPage('scheduleType'),
            plannedAuditMonth: extractFromPage('plannedAuditMonth'), plannedAuditYear: extractFromPage('plannedAuditYear'),
            businessUnits, isWWOps, siteName: extractFromPage('siteName'), siteAddress: extractFromPage('siteAddress'),
            sourcingVendorManager: extractFromPage('sourcingVendorManager'),
            sourcingVendorManagerEmail: extractFromPage('sourcingVendorManagerEmail'),
            supplierName: extractFromPage('supplierName'), supplierEmail: extractFromPage('supplierEmail'),
            supplierPhone: extractFromPage('supplierPhone')
        };
        auditData.caseTitle = generateCaseTitle(auditData);
        return auditData;
    }

    function extractFromPage(fieldType) {
        const extractors = {
            siteId: () => findFirstMatchingElement(CONFIG.selectors.siteId),
            auditId: () => findFirstMatchingElement(CONFIG.selectors.auditId),
            companyName: extractCompanyNameFromRelatedSites,
            country: extractCountryFromPage, auditType: extractAuditTypeFromPage,
            scheduleType: extractScheduleTypeFromPage, plannedAuditMonth: extractPlannedAuditMonth,
            plannedAuditYear: extractPlannedAuditYear, siteName: extractSiteNameFromPage,
            siteAddress: extractSiteAddressFromPage, sourcingVendorManager: extractSourcingManagerFromContacts,
            sourcingVendorManagerEmail: extractSourcingManagerEmailFromContacts,
            supplierName: extractSupplierNameFromContacts, supplierEmail: extractSupplierEmailFromContacts,
            supplierPhone: extractSupplierPhoneFromContacts
        };
        return extractors[fieldType] ? extractors[fieldType]() : null;
    }

    function extractOrganizationFromDropdown() {
        const el = document.querySelector('select[name="auditCompany"] option[selected]');
        return el ? el.textContent.trim() : 'SGS';
    }

    function findFirstMatchingElement(selectors) {
        for (const selector of selectors) { const el = document.querySelector(selector); if (el) return el.value || el.textContent.trim(); }
        return null;
    }

    function extractCompanyNameFromRelatedSites() {
        const table = document.querySelector('.relatedSites table');
        if (!table) return 'Amazon Sourcing Contacts';
        const rows = table.querySelectorAll('tr');
        for (let row of rows) {
            const typeCell = row.querySelector('td:nth-child(2)');
            if (typeCell && typeCell.textContent.trim() === 'Headquarter') {
                const nameCell = row.querySelector('td:first-child a');
                return nameCell ? nameCell.textContent.trim() : 'Amazon Sourcing Contacts';
            }
        }
        return 'Amazon Sourcing Contacts';
    }

    function extractCountryFromPage() {
        const sel = document.querySelector('select[name="country"] option[selected]');
        if (sel) return sel.textContent.trim();
        const el = document.querySelector('.country') || document.querySelector('[data-field="country"]');
        return el ? el.textContent.trim() : 'China';
    }

    function extractAuditTypeFromPage() {
        const sel = document.querySelector('select[name="auditType"] option[selected]');
        return sel ? sel.textContent.trim() : 'Maintenance Audit';
    }

    function extractScheduleTypeFromPage() {
        const group = document.querySelector('[data-a-button-group*="scheduleType"]');
        if (group) { const btn = group.querySelector('.a-button-selected button'); if (btn) return btn.textContent.trim(); }
        const btns = document.querySelectorAll('button[name*="scheduleType"]');
        for (let btn of btns) { if (btn.closest('.a-button-selected')) return btn.textContent.trim(); }
        return 'Scheduled';
    }

    function extractPlannedAuditMonth() {
        const sel = document.querySelector('select[name="plannedAuditMonth"] option[selected]');
        if (sel) {
            const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const idx = parseInt(sel.value) - 1;
            return monthNames[idx] || sel.textContent.trim();
        }
        return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][new Date().getMonth()];
    }

    function extractPlannedAuditYear() {
        const sel = document.querySelector('select[name="plannedAuditYear"] option[selected]');
        return sel ? (sel.value || sel.textContent.trim()) : new Date().getFullYear().toString();
    }

    function extractBusinessUnitsFromPage() {
        const table = document.querySelector('.businessUnitProfiles table');
        if (!table) return { businessUnits: ['AWS'], isWWOps: false };
        const businessUnits = []; let hasWWOps = false;
        const rows = table.querySelectorAll('tr.businessUnitProfile');
        for (let row of rows) {
            const nameCell = row.querySelector('td:first-child');
            if (nameCell) { const buName = nameCell.textContent.trim(); businessUnits.push(buName); if (buName === 'WWOps') hasWWOps = true; }
        }
        return { businessUnits, isWWOps: hasWWOps };
    }

    function extractSiteNameFromPage() {
        const inp = document.querySelector('input[name="name"]');
        if (inp) return inp.value;
        const el = document.querySelector('h3') || document.querySelector('.site-name');
        return el ? el.textContent.trim() : '';
    }

    function extractSiteAddressFromPage() {
        const parts = [
            document.querySelector('input[name="streetAddress"]')?.value || '',
            document.querySelector('input[name="city"]')?.value || '',
            document.querySelector('input[name="state"]')?.value || '',
            document.querySelector('input[name="postalCode"]')?.value || '',
            extractCountryFromPage() || ''
        ].filter(p => p.trim());
        return parts.join(', ');
    }

    function findContactsTable() {
        for (const sel of CONFIG.selectors.contactsTable) { const t = document.querySelector(sel); if (t) return t; }
        return null;
    }

    function isSourcingManagerRow(titleCell, sourceCell) {
        return titleCell && (titleCell.textContent.includes('Vendor Manager') || titleCell.textContent.includes('Sourcing Manager')) && sourceCell && sourceCell.textContent.includes('Sourcing Team');
    }

    function isSupplierRow(nameCell, emailCell, titleCell) {
        if (!nameCell) return false;
        const name = nameCell.textContent.trim(), email = emailCell ? emailCell.textContent.trim() : '', title = titleCell ? titleCell.textContent.trim() : '';
        if (nameCell.querySelector('a') && (title.includes('Vendor Manager') || title.includes('Sourcing Manager'))) return false;
        return name && name !== '-' && ((email && email !== '-' && !email.includes('@amazon.') && email.includes('@')) || !nameCell.querySelector('a'));
    }

    function extractSourcingManagerFromContacts() {
        const table = findContactsTable(); if (!table) return '';
        const managers = []; const rows = table.querySelectorAll('tr.contact');
        for (let row of rows) { if (isSourcingManagerRow(row.querySelector('td:nth-child(3)'), row.querySelector('td:nth-child(5)')) && row.querySelector('td:first-child a')) managers.push(row.querySelector('td:first-child a').textContent.trim()); }
        return managers.join(' / ');
    }

    function extractSourcingManagerEmailFromContacts() {
        const table = findContactsTable(); if (!table) return '';
        const emails = []; const rows = table.querySelectorAll('tr.contact');
        for (let row of rows) { if (isSourcingManagerRow(row.querySelector('td:nth-child(3)'), row.querySelector('td:nth-child(5)'))) { const ec = row.querySelector('td:nth-child(2)'); if (ec && ec.textContent !== '-') emails.push(ec.textContent.trim()); } }
        return emails.join(' / ');
    }

    function extractSupplierNameFromContacts() {
        const table = findContactsTable(); if (!table) return '';
        const names = []; const rows = table.querySelectorAll('tr.contact');
        for (let row of rows) { const nc = row.querySelector('td:first-child'), ec = row.querySelector('td:nth-child(2)'), tc = row.querySelector('td:nth-child(3)'); if (isSupplierRow(nc, ec, tc)) names.push(nc.textContent.trim()); }
        return names.join(' / ');
    }

    function extractSupplierEmailFromContacts() {
        const table = findContactsTable(); if (!table) return '';
        const emails = []; const rows = table.querySelectorAll('tr.contact');
        for (let row of rows) { const nc = row.querySelector('td:first-child'), ec = row.querySelector('td:nth-child(2)'), tc = row.querySelector('td:nth-child(3)'); if (isSupplierRow(nc, ec, tc) && ec) { const e = ec.textContent.trim(); if (e && e !== '-' && !e.includes('@amazon.') && e.includes('@')) emails.push(e); } }
        return emails.join(' / ');
    }

    function extractSupplierPhoneFromContacts() {
        const table = findContactsTable(); if (!table) return '';
        const phones = []; const rows = table.querySelectorAll('tr.contact');
        for (let row of rows) { const nc = row.querySelector('td:first-child'), ec = row.querySelector('td:nth-child(2)'), tc = row.querySelector('td:nth-child(3)'), pc = row.querySelector('td:nth-child(4)'); if (isSupplierRow(nc, ec, tc) && pc) { const p = pc.textContent.trim(); if (p && p !== '-') phones.push(p); } }
        return phones.join(' / ');
    }

    // ================================================================
    // PHONETOOL
    // ================================================================

    function validateAmazonAlias(alias) {
        if (!alias || typeof alias !== 'string') return null;
        alias = alias.trim();
        if (alias.length < 2 || alias.length > 20) return null;
        if (!/^[a-zA-Z0-9][a-zA-Z0-9\-_]*$/.test(alias)) return null;
        const bad = [/^(admin|root|system|test)$/i, /\.(exe|bat|cmd|sh)$/i, /<script>/i, /javascript:/i, /\.\./];
        for (const p of bad) { if (p.test(alias)) return null; }
        return alias.toLowerCase();
    }

    function fetchUserDetailsFromPhonetool(alias, callback) {
        const validated = validateAmazonAlias(alias);
        if (!validated) { callback(null); return; }
        GM_xmlhttpRequest({
            method: 'GET', url: `${CONFIG.urls.phonetoolApi}${encodeURIComponent(validated)}.json`,
            headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json', 'Cache-Control': 'no-cache' },
            onload: function(response) {
                if (response.status === 200) {
                    try {
                        const d = JSON.parse(response.responseText);
                        const details = { fullName: `${d.first_name || ''} ${d.last_name || ''}`.trim(), email: d.email || null, alias: d.login || validated };
                        callback(details.fullName ? details : null);
                    } catch (e) { callback(null); }
                } else callback(null);
            },
            onerror: () => callback(null)
        });
    }

    function fetchUserDetails(alias) { return new Promise(resolve => fetchUserDetailsFromPhonetool(alias, resolve)); }

    function fetchMultipleUserDetails(aliases) {
        return new Promise(resolve => {
            if (aliases.length === 0) { resolve([]); return; }
            const results = []; let completed = 0;
            aliases.forEach((alias, index) => {
                fetchUserDetailsFromPhonetool(alias, (details) => { results[index] = details; completed++; if (completed === aliases.length) resolve(results); });
            });
        });
    }

    async function enhanceWithPhonetoolData(auditData) {
        if (auditData.sourcingVendorManager.includes(' / ')) {
            const aliases = auditData.sourcingVendorManager.split(' / ');
            const origEmails = auditData.sourcingVendorManagerEmail ? auditData.sourcingVendorManagerEmail.split(' / ') : [];
            const results = await fetchMultipleUserDetails(aliases);
            const names = [], emails = [];
            results.forEach((d, i) => { names.push(d?.fullName || aliases[i]); if (d?.email) emails.push(d.email); else if (origEmails[i]) emails.push(origEmails[i]); });
            auditData.sourcingVendorManager = names.join(' / ');
            if (emails.length > 0) auditData.sourcingVendorManagerEmail = emails.join(' / ');
        } else {
            const d = await fetchUserDetails(auditData.sourcingVendorManager);
            if (d) { if (d.fullName) auditData.sourcingVendorManager = d.fullName; if (d.email) auditData.sourcingVendorManagerEmail = d.email; }
        }
    }

    async function proceedWithCaseCreation(auditData) {
        GM_setValue('auditData', JSON.stringify(auditData));
        alert(`Audit data collected for ${auditData.selectedOrganization}!${auditData.sourcingVendorManagerEmail ? ' ✓ Name and email retrieved from phonetool.' : ''}`);
        window.open(CONFIG.urls.viciCreateCase, '_blank');
    }

    // ================================================================
    // CCT FORM FILLING (VICI page)
    // ================================================================

    function fillFormWithStoredData() {
        const storedData = GM_getValue('auditData');
        if (!storedData) return;
        try {
            const auditData = JSON.parse(storedData);
            const viciDisplayName = CONFIG.organizationDisplayMapping[auditData.selectedOrganization] || auditData.selectedOrganization;
            setTimeout(() => setOrganizationDropdown(viciDisplayName), 2000);
            setTimeout(() => fillKatalForm(auditData), 3000);
        } catch (e) { console.error('Error parsing stored audit data:', e); }
    }

    function setOrganizationDropdown(targetOrg) {
        try {
            const dd = document.querySelector('[data-testid="AccountPickerContainer"] kat-dropdown');
            if (!dd) return;
            const orgId = CONFIG.organizationMapping[targetOrg]; if (!orgId) return;
            dd.setAttribute('value', orgId); dd.setAttribute('selected-value', orgId);
            if (dd.value !== undefined) dd.value = orgId;
            ['change', 'katal-change', 'valueChanged'].forEach(e => dd.dispatchEvent(new CustomEvent(e, { bubbles: true, detail: { value: orgId } })));
        } catch (e) { console.error('Error setting org dropdown:', e); }
    }

    function fillKatalForm(data) {
        const fieldMappings = [
            { field: 'caseTitle', label: 'Case Title*', type: 'kat-input' },
            { field: 'siteId', label: 'Site Id*', type: 'kat-input' },
            { field: 'auditId', label: 'Audit Id*', type: 'kat-input' },
            { field: 'companyName', label: 'Company Name*', type: 'kat-input' },
            { field: 'siteName', label: 'Site Name*', type: 'kat-input' },
            { field: 'siteAddress', label: 'Site Address*', type: 'kat-textarea' },
            { field: 'sourcingVendorManager', label: 'Sourcing/Vendor Manager*', type: 'kat-input' },
            { field: 'sourcingVendorManagerEmail', label: 'Sourcing/Vendor Manager E-mail*', type: 'kat-input' },
            { field: 'supplierName', label: 'Supplier Name*', type: 'kat-input' },
            { field: 'supplierEmail', label: 'Email*', type: 'kat-input' },
            { field: 'supplierPhone', label: 'Supplier Phone Number*', type: 'kat-input' }
        ];
        const dropdownMappings = [
            { field: 'country', label: 'Country*' }, { field: 'auditType', label: 'Audit Type*' },
            { field: 'scheduleType', label: 'Schedule Type*' }, { field: 'plannedAuditMonth', label: 'Planned Audit Month*' },
            { field: 'plannedAuditYear', label: 'Planned Audit Year*' }
        ];
        let filled = 0;
        fieldMappings.forEach(m => {
            const val = data[m.field]; if (!val) return;
            const el = document.querySelector(`${m.type}[label="${m.label}"]`);
            if (el && setKatalElementValue(el, val)) filled++;
        });
        dropdownMappings.forEach(m => {
            const val = data[m.field]; if (!val) return;
            const el = document.querySelector(`kat-dropdown[label="${m.label}"]`);
            if (el) { const mapped = CONFIG.valueMapping[val] || val; if (setKatalDropdownValue(el, mapped)) filled++; }
        });
        if (filled > 0) { GM_deleteValue('auditData'); setTimeout(triggerFormValidation, 2000); }
    }

    function setKatalElementValue(element, value) {
        try {
            let target = element.shadowRoot?.querySelector('input') || element.shadowRoot?.querySelector('textarea') ||
                element.querySelector('input') || element.querySelector('textarea') ||
                (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' ? element : null);
            if (target) { target.value = value; ['input', 'change', 'blur'].forEach(e => target.dispatchEvent(new Event(e, { bubbles: true }))); }
            if (element.value !== undefined) element.value = value;
            element.setAttribute('value', value);
            ['change', 'input', 'katal-change', 'valueChanged'].forEach(e => element.dispatchEvent(new CustomEvent(e, { bubbles: true, detail: { value } })));
            return true;
        } catch (e) { return false; }
    }

    function setKatalDropdownValue(element, val) {
        try {
            element.setAttribute('value', val); element.setAttribute('title', val);
            if (element.value !== undefined) element.value = val;
            ['change', 'katal-change', 'valueChanged'].forEach(e => element.dispatchEvent(new CustomEvent(e, { bubbles: true, detail: { value: val } })));
            return true;
        } catch (e) { return false; }
    }

    function triggerFormValidation() {
        const form = document.querySelector('form') || document.querySelector('[role="form"]');
        if (form) form.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelectorAll('kat-input, kat-dropdown, kat-textarea').forEach(el => el.dispatchEvent(new Event('blur', { bubbles: true })));
    }

    // ================================================================
    // AIRTABLE FUNCTIONALITY (integrated — no nested IIFE)
    // ================================================================

    function extractAuditCompanyForAirtable() {
        const el = findByXpath("//span[@aria-labelledby='select2-auditCompany-7z-container']//span[1]");
        if (el) {
            const t = el.textContent.trim();
            if (t.includes('QIMA')) return 'QIMA';
            if (t.includes('Arche')) return 'Arche Advisors';
            if (t.includes('Bureau')) return 'Bureau Veritas';
            if (t.includes('Euro')) return 'Eurofins';
        }
        const sel = document.querySelector('select[name="auditCompany"] option[selected]');
        if (sel) {
            const t = sel.textContent.trim();
            if (t.includes('QIMA')) return 'QIMA';
            if (t.includes('Arche')) return 'Arche Advisors';
            if (t.includes('Bureau')) return 'Bureau Veritas';
            if (t.includes('Euro')) return 'Eurofins';
        }
        return null;
    }

    function extractAirtableSiteId() {
        const el = findByXpath("(//div[@class='a-box-inner a-padding-mini'])[2]");
        return el ? el.textContent.trim() : '';
    }

    function extractAirtableAuditId() {
        const el = findByXpath("(//div[@class='a-box-inner a-padding-mini'])[3]");
        return el ? el.textContent.trim() : '';
    }

    function extractAirtableCountry() {
        const el = findByXpath("(//span[@class='select2-selection__rendered'])[2]");
        return el ? el.textContent.trim() : '';
    }

    function extractAirtableAuditType() {
        const selectors = ['#select2-auditType-lq-container', '#select2-auditType-lq-container > span', 'span[id*="select2-auditType"]'];
        for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el) {
                const text = (el.textContent || el.getAttribute('title') || '').trim();
                if (text && text !== '' && text !== 'Select' && text !== '--') return text;
            }
        }
        const el = findByXpath("//span[@aria-labelledby='select2-auditType-no-container']//span[1]");
        if (el) { const text = el.textContent.trim(); if (text && text !== '') return text; }
        const selectEl = document.querySelector('select[name="auditType"]');
        if (selectEl) {
            const opt = selectEl.options[selectEl.selectedIndex];
            if (opt) { const text = opt.textContent.trim(); if (text && text !== 'Select' && text !== '--') return text; }
        }
        return '';
    }

    function extractAirtableScheduleType() {
        const group = findByXpath("(//ul[@data-a-button-group='{\"name\":\"scheduleType\"}'])[1]");
        if (group) { const selected = group.querySelector('.a-button-selected button'); if (selected) return selected.textContent.trim(); }
        return '';
    }

    function extractAirtableMonth() {
        const el = findByXpath("//span[@aria-labelledby='select2-plannedAuditMonth-xe-container']//span[1]");
        return el ? el.textContent.trim() : '';
    }

    function collectAuditDataForAirtable() {
        const auditCompany = extractAuditCompanyForAirtable();
        const validCompanies = ['QIMA', 'Arche Advisors', 'Bureau Veritas', 'Eurofins'];

        if (!auditCompany || !validCompanies.includes(auditCompany)) {
            // Show selection dialog
            const overlay = document.createElement('div');
            overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:100000;display:flex;align-items:center;justify-content:center;';
            const dialog = document.createElement('div');
            dialog.style.cssText = 'background:#fff;border-radius:12px;padding:24px;max-width:400px;width:90%;font-family:Arial,sans-serif;';
            dialog.innerHTML = `
                <h3 style="margin:0 0 16px;color:#232f3e;">Select Airtable Target</h3>
                <p style="color:#666;font-size:13px;margin-bottom:16px;">Could not auto-detect audit company. Please select:</p>
                <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
                    ${validCompanies.map(c => `<label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="radio" name="atCompany" value="${c}"> ${c}</label>`).join('')}
                </div>
                <div style="display:flex;gap:10px;justify-content:flex-end;">
                    <button id="atCancel" style="padding:8px 16px;border:1px solid #ccc;border-radius:6px;background:#fff;cursor:pointer;">Cancel</button>
                    <button id="atProceed" style="padding:8px 16px;border:none;border-radius:6px;background:#9b59b6;color:#fff;font-weight:700;cursor:pointer;">Proceed</button>
                </div>`;
            overlay.appendChild(dialog);
            document.body.appendChild(overlay);

            dialog.querySelector('#atCancel').onclick = () => overlay.remove();
            dialog.querySelector('#atProceed').onclick = () => {
                const sel = dialog.querySelector('input[name="atCompany"]:checked');
                if (!sel) { alert('Please select a company'); return; }
                overlay.remove();
                doCollectAndStoreAirtable(sel.value);
            };
            return;
        }

        doCollectAndStoreAirtable(auditCompany);
    }

    function doCollectAndStoreAirtable(auditCompany) {
        try {
            const auditTypeRaw = extractAirtableAuditType();
            const auditTypeMapped = CONFIG.auditTypeMap[auditTypeRaw] || auditTypeRaw;

            const airtableData = {
                auditCompany,
                siteId: extractAirtableSiteId(),
                auditId: extractAirtableAuditId(),
                country: extractAirtableCountry(),
                auditType: auditTypeMapped,
                scheduleType: extractAirtableScheduleType(),
                month: extractAirtableMonth(),
                todaysDate: getTodaysDate('M/D/YYYY')
            };

            console.log('Collected Airtable Data:', airtableData);
            GM_setValue('airtableData', JSON.stringify(airtableData));

            const urlMap = {
                'QIMA': CONFIG.urls.airtableQIMA,
                'Arche Advisors': CONFIG.urls.airtableArche,
                'Bureau Veritas': CONFIG.urls.airtableBureau,
                'Eurofins': CONFIG.urls.airtableEurofins
            };

            alert(
                `Audit data collected for ${auditCompany}!\n\n` +
                `Audit ID: ${airtableData.auditId}\n` +
                `Site ID: ${airtableData.siteId}\n` +
                `Country: ${airtableData.country}\n` +
                `Audit Type: ${airtableData.auditType}\n` +
                `Schedule Type: ${airtableData.scheduleType}\n` +
                `Today's Date: ${airtableData.todaysDate}\n\n` +
                `Opening Airtable...`
            );
            window.open(urlMap[auditCompany] || CONFIG.urls.airtableQIMA, '_blank');
        } catch (error) {
            console.error('Error collecting Airtable data:', error);
            alert('Error collecting data: ' + error.message);
        }
    }

    // ================================================================
    // AIRTABLE: PASTE BUTTON
    // ================================================================

    function addPasteButtonForAirtable() {
        if (document.getElementById('paste-from-rosebread-btn')) return;
        const storedData = GM_getValue('airtableData');
        if (!storedData) return;
        const pasteButton = document.createElement('button');
        pasteButton.id = 'paste-from-rosebread-btn';
        pasteButton.innerHTML = '📋 Paste Values from Rosebread';
        pasteButton.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 10000;
            background: #ff6b6b; color: white; border: none;
            padding: 12px 20px; border-radius: 8px; font-size: 14px;
            font-weight: 600; cursor: pointer;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        `;
        pasteButton.addEventListener('mouseenter', () => pasteButton.style.background = '#ee5a52');
        pasteButton.addEventListener('mouseleave', () => pasteButton.style.background = '#ff6b6b');
        pasteButton.addEventListener('click', () => pasteDataToAirtable());
        document.body.appendChild(pasteButton);
    }

    // ================================================================
    // AIRTABLE: DESELECT / CLOSE HELPERS
    // ================================================================

    async function deselectCurrentField() {
        if (document.activeElement && document.activeElement !== document.body) {
            document.activeElement.blur();
            await delay(50);
        }
        const detailView = document.getElementById('detailView');
        if (!detailView) return;

        const labels = detailView.querySelectorAll('div');
        for (const label of labels) {
            const text = getDirectText(label).trim().toLowerCase();
            if (text.length > 2 && text.length < 30 &&
                !label.querySelector('input, textarea, select, button') &&
                isVisible(label)) {
                const rect = label.getBoundingClientRect();
                if (rect.left < window.innerWidth / 2 && rect.width < 300) {
                    label.click();
                    await delay(80);
                    return;
                }
            }
        }
        const rect = detailView.getBoundingClientRect();
        detailView.dispatchEvent(new MouseEvent('click', {
            bubbles: true, clientX: rect.left + 20, clientY: rect.top + 10
        }));
        await delay(80);
    }

    async function closeDropdownOnly(labelCell) {
        if (document.activeElement && document.activeElement !== document.body) {
            document.activeElement.blur();
            await delay(30);
        }
        if (labelCell && isVisible(labelCell)) {
            labelCell.click();
            await delay(80);
            return;
        }
        await deselectCurrentField();
    }

    // ================================================================
    // AIRTABLE: UNIVERSAL LABEL-BASED FIELD FINDER
    // ================================================================

    function findAirtableFieldByLabel(labelText) {
        const detailView = document.getElementById('detailView');
        if (!detailView) { console.warn('❌ detailView not found'); return null; }

        const labelLower = labelText.toLowerCase().trim();
        const containers = detailView.querySelectorAll(':scope > div > div > div');

        for (const container of containers) {
            const rows = container.children;
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                if (!row || !row.children || row.children.length < 2) continue;
                const labelCell = row.children[0];
                const valueCell = row.children[1];
                if (!labelCell || !valueCell) continue;
                const cellText = labelCell.textContent.trim().toLowerCase();
                if (cellText.includes(labelLower) || labelLower.includes(cellText)) {
                    if (cellText.length < 2) continue;
                    return { valueCell, labelCell, row };
                }
            }
        }

        const allDivs = detailView.querySelectorAll('div');
        for (const div of allDivs) {
            const directText = getDirectText(div).toLowerCase().trim();
            if (directText.length < 2 || directText.length > 80) continue;
            if (directText.includes(labelLower) || labelLower.includes(directText)) {
                let current = div;
                for (let depth = 0; depth < 6; depth++) {
                    const parent = current.parentElement;
                    if (!parent) break;
                    const siblings = Array.from(parent.children);
                    if (siblings.length >= 2) {
                        if (siblings[0] === current || siblings[0].contains(div)) {
                            return { valueCell: siblings[1], labelCell: siblings[0], row: parent };
                        }
                    }
                    current = parent;
                }
            }
        }

        const walker = document.createTreeWalker(detailView, NodeFilter.SHOW_TEXT, null, false);
        while (walker.nextNode()) {
            const textNode = walker.currentNode;
            const text = textNode.textContent.trim().toLowerCase();
            if (text.includes(labelLower) || labelLower.includes(text)) {
                if (text.length < 2 || text.length > 80) continue;
                let el = textNode.parentElement;
                for (let depth = 0; depth < 8; depth++) {
                    if (!el) break;
                    const parent = el.parentElement;
                    if (!parent) break;
                    const siblings = Array.from(parent.children);
                    if (siblings.length >= 2) {
                        const idx = siblings.indexOf(el);
                        if (idx === 0 || siblings[0].contains(el)) {
                            return { valueCell: siblings[1] || siblings[idx + 1], labelCell: siblings[0], row: parent };
                        }
                    }
                    el = parent;
                }
            }
        }
        console.warn(`❌ Could not find field with label "${labelText}"`);
        return null;
    }

    // ================================================================
    // AIRTABLE: FILL FUNCTIONS
    // ================================================================

    async function fillAirtableFieldByLabel(labelText, value, fieldType, fieldName) {
        console.log(`\n======== FILL: "${fieldName}" (${fieldType}) = "${value}" [label: "${labelText}"] ========`);
        const found = findAirtableFieldByLabel(labelText);
        if (!found) { console.error(`❌ Field "${fieldName}" not found by label "${labelText}"`); return false; }
        const { valueCell, labelCell } = found;

        try {
            switch (fieldType) {
                case 'text': return await fillAirtableText(valueCell, labelCell, value, fieldName);
                case 'dropdown': return await fillAirtableDropdown(valueCell, labelCell, value, fieldName);
                case 'date': return await fillAirtableDate(valueCell, labelCell, value, fieldName);
                case 'linkedRecord': return await fillAirtableLinkedRecord(valueCell, labelCell, value, fieldName);
                default: console.warn(`Unknown field type: ${fieldType}`); return false;
            }
        } catch (error) {
            console.error(`Error filling "${fieldName}":`, error);
            await closeDropdownOnly(labelCell);
            return false;
        }
    }

    async function activateAirtableValueCell(valueCell) {
        await clickAirtableElement(valueCell);
        await delay(150);
        const innerTarget = findDeepestClickable(valueCell);
        if (innerTarget && innerTarget !== valueCell) {
            await clickAirtableElement(innerTarget);
            await delay(100);
        }
    }

    function findDeepestClickable(parent) {
        const candidates = parent.querySelectorAll('div, span, textarea, input');
        let deepest = parent;
        for (const el of candidates) { if (isVisible(el)) deepest = el; }
        return deepest;
    }

    async function clickAirtableElement(element) {
        element.scrollIntoView?.({ block: 'nearest' });
        element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
        element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
        await delay(15);
        element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
        element.click();
        await delay(30);
    }

    // ========== FILL: TEXT ==========
    async function fillAirtableText(valueCell, labelCell, value, fieldName) {
        await activateAirtableValueCell(valueCell);
        let input = findAirtableInputInContext(valueCell);
        if (!input) {
            const inner = valueCell.querySelector('div') || valueCell;
            inner.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
            await delay(200);
            input = findAirtableInputInContext(valueCell);
        }
        if (!input) {
            const editable = valueCell.querySelector('[contenteditable="true"]');
            if (editable) {
                editable.focus(); editable.textContent = value;
                editable.dispatchEvent(new Event('input', { bubbles: true }));
                await delay(50); await closeDropdownOnly(labelCell); return true;
            }
            console.error(`❌ No input found for text "${fieldName}"`); return false;
        }
        const result = await fillAirtableInputDirectly(input, value, fieldName);
        await delay(50); await closeDropdownOnly(labelCell); return result;
    }

    // ========== FILL: DROPDOWN ==========
    async function fillAirtableDropdown(valueCell, labelCell, value, fieldName) {
        await activateAirtableValueCell(valueCell);
        await delay(250);

        let found = await waitFor(() => findAirtableDropdownOptionSync(value), 600);
        if (found) { await clickAirtableElement(found); await delay(80); await closeDropdownOnly(labelCell); return true; }

        const inner = valueCell.querySelector('div') || valueCell;
        inner.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await delay(400);
        found = await waitFor(() => findAirtableDropdownOptionSync(value), 500);
        if (found) { await clickAirtableElement(found); await delay(80); await closeDropdownOnly(labelCell); return true; }

        const chevron = valueCell.querySelector('svg, [class*="chevron"], [class*="arrow"], [class*="icon"]');
        if (chevron && isVisible(chevron)) {
            await clickAirtableElement(chevron); await delay(300);
            found = await waitFor(() => findAirtableDropdownOptionSync(value), 500);
            if (found) { await clickAirtableElement(found); await delay(80); await closeDropdownOnly(labelCell); return true; }
        }

        const searchInput = findAirtableDropdownSearchInput();
        if (searchInput) {
            const result = await typeAndSelectAirtableOption(searchInput, value, fieldName);
            await closeDropdownOnly(labelCell); return result;
        }

        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
            const result = await typeAndSelectAirtableOption(active, value, fieldName);
            await closeDropdownOnly(labelCell); return result;
        }

        console.warn(`❌ Could not fill dropdown "${fieldName}"`);
        await closeDropdownOnly(labelCell); return false;
    }

    function findAirtableDropdownOptionSync(value) {
        const valueLower = value.toLowerCase().trim();
        const optionSelectors = [
            '[role="option"]', '[role="menuitemradio"]', '[role="menuitem"]',
            '[role="listbox"] [role="option"]', '[data-tutorial-selector-id="select-option"]',
            '[class*="selectOption"]', '[class*="menuItem"]', '[class*="optionCellContent"]',
            '[class*="cellEditorSelectOption"]', '[class*="SingleSelectOption"]',
            '[class*="dropdownOption"]', '.optionList .option', 'li[role="option"]', 'div[role="option"]'
        ];
        for (const selector of optionSelectors) {
            const options = document.querySelectorAll(selector);
            for (const option of options) {
                if (!isVisible(option)) continue;
                if (option.textContent.trim().toLowerCase() === valueLower) return option;
            }
        }
        for (const selector of optionSelectors) {
            const options = document.querySelectorAll(selector);
            for (const option of options) {
                if (!isVisible(option)) continue;
                const optText = option.textContent.trim().toLowerCase();
                if (optText.includes(valueLower) || valueLower.includes(optText)) return option;
            }
        }
        return null;
    }

    // ========== FILL: DATE ==========
    async function fillAirtableDate(valueCell, labelCell, value, fieldName) {
        await activateAirtableValueCell(valueCell);
        await delay(250);

        let dateInput = findAirtableDateInput(valueCell);
        if (!dateInput) {
            const inner = valueCell.querySelector('div') || valueCell;
            inner.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
            await delay(300);
            dateInput = findAirtableDateInput(valueCell);
        }
        if (!dateInput) {
            const overlays = document.querySelectorAll('[role="dialog"], [class*="portal"], [class*="Portal"], [class*="overlay"], [class*="popover"], [class*="datePicker"], [class*="DatePicker"]');
            for (const overlay of overlays) {
                if (!isVisible(overlay)) continue;
                const inputs = overlay.querySelectorAll('input');
                for (const inp of inputs) { if (isVisible(inp)) { dateInput = inp; break; } }
                if (dateInput) break;
            }
        }
        if (!dateInput) {
            const active = document.activeElement;
            if (active && active.tagName === 'INPUT') dateInput = active;
        }

        if (dateInput) {
            dateInput.focus(); await delay(50);
            dateInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', keyCode: 65, ctrlKey: true, bubbles: true }));
            await delay(30);
            if (dateInput.select) dateInput.select();
            await delay(30);

            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (nativeSetter) nativeSetter.call(dateInput, value);
            else dateInput.value = value;
            dateInput.dispatchEvent(new Event('input', { bubbles: true }));
            dateInput.dispatchEvent(new Event('change', { bubbles: true }));
            await delay(100);

            if (dateInput.value !== value) {
                if (nativeSetter) nativeSetter.call(dateInput, '');
                dateInput.dispatchEvent(new Event('input', { bubbles: true }));
                await delay(50);
                for (const char of value) {
                    dateInput.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
                    dateInput.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true }));
                    if (nativeSetter) nativeSetter.call(dateInput, dateInput.value + char);
                    dateInput.dispatchEvent(new InputEvent('input', { data: char, inputType: 'insertText', bubbles: true }));
                    dateInput.dispatchEvent(new KeyboardEvent('keyup', { key: char, bubbles: true }));
                    await delay(20);
                }
                await delay(80);
            }

            dateInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, code: 'Enter', bubbles: false }));
            await delay(80);
            dateInput.blur();
            await delay(80);
            await closeDropdownOnly(labelCell);
            return true;
        }

        // Fallback: Today button or calendar cell
        const todayBtn = findAirtableTodayButton();
        if (todayBtn) { await clickAirtableElement(todayBtn); await delay(100); await closeDropdownOnly(labelCell); return true; }
        const todayCell = findAirtableTodayInCalendar();
        if (todayCell) { await clickAirtableElement(todayCell); await delay(100); await closeDropdownOnly(labelCell); return true; }

        console.warn(`❌ Could not fill date "${fieldName}"`);
        await closeDropdownOnly(labelCell); return false;
    }

    // ========== FILL: LINKED RECORD ==========
    async function fillAirtableLinkedRecord(valueCell, labelCell, value, fieldName) {
        await activateAirtableValueCell(valueCell);
        await delay(200);

        let pickerInput = findAirtableRecordPickerInput();
        if (!pickerInput) {
            const addBtn = valueCell.querySelector('[class*="add"], [class*="Add"], [class*="expand"], [class*="Expand"], [class*="plus"], [class*="Plus"], button, [role="button"]');
            if (addBtn && isVisible(addBtn)) { addBtn.click(); await delay(250); pickerInput = findAirtableRecordPickerInput(); }
        }
        if (!pickerInput) {
            const inner = valueCell.querySelector('div') || valueCell;
            inner.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
            await delay(250);
            pickerInput = findAirtableRecordPickerInput();
        }
        if (!pickerInput) {
            const placeholder = valueCell.querySelector('[class*="placeholder"], [class*="Placeholder"], [class*="prompt"]');
            if (placeholder) { placeholder.click(); await delay(250); pickerInput = findAirtableRecordPickerInput(); }
        }
        if (!pickerInput) {
            const allInputs = document.querySelectorAll('input[type="text"]');
            for (const inp of allInputs) {
                if (isVisible(inp) && !inp.closest('#paste-from-rosebread-btn')) {
                    const rect = inp.getBoundingClientRect();
                    if (rect.width > 50 && rect.height > 15) { pickerInput = inp; break; }
                }
            }
        }
        if (!pickerInput) return await fillAirtableText(valueCell, labelCell, value, fieldName);

        pickerInput.focus(); await delay(50);
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) nativeSetter.call(pickerInput, '');
        pickerInput.dispatchEvent(new Event('input', { bubbles: true }));
        await delay(50);

        for (const char of value) {
            pickerInput.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
            pickerInput.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true }));
            if (nativeSetter) nativeSetter.call(pickerInput, pickerInput.value + char);
            pickerInput.dispatchEvent(new InputEvent('input', { data: char, inputType: 'insertText', bubbles: true }));
            pickerInput.dispatchEvent(new KeyboardEvent('keyup', { key: char, bubbles: true }));
            await delay(20);
        }

        let found = await waitFor(() => findAirtableDropdownOptionSync(value), 1200, 50);
        if (found) {
            await clickAirtableElement(found);
            await delay(100); await closeDropdownOnly(labelCell); return true;
        }

        pickerInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, code: 'Enter', bubbles: true }));
        await delay(200);

        const createOption = findAirtableCreateRecordOption(value);
        if (createOption) { await clickAirtableElement(createOption); await delay(100); }

        await closeDropdownOnly(labelCell);
        return true;
    }

    // ========== AIRTABLE: SHARED HELPERS ==========

    async function fillAirtableInputDirectly(input, value, fieldName) {
        try {
            input.focus(); await delay(50);
            if (input.select) input.select();
            await delay(30);
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', keyCode: 65, ctrlKey: true, bubbles: true }));
            await delay(30);

            const proto = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
            const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

            if (nativeSetter) nativeSetter.call(input, value);
            else input.value = value;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            await delay(80);

            if (input.value !== value) {
                if (nativeSetter) nativeSetter.call(input, '');
                input.dispatchEvent(new Event('input', { bubbles: true }));
                await delay(50);
                for (const char of value) {
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
                    input.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true }));
                    if (nativeSetter) nativeSetter.call(input, input.value + char);
                    input.dispatchEvent(new InputEvent('input', { data: char, inputType: 'insertText', bubbles: true }));
                    input.dispatchEvent(new KeyboardEvent('keyup', { key: char, bubbles: true }));
                    await delay(15);
                }
                await delay(80);
            }
            input.blur(); await delay(80);
            return true;
        } catch (error) { console.error(`Error filling input for ${fieldName}:`, error); return false; }
    }

    function findAirtableInputInContext(valueCell) {
        let input = valueCell.querySelector('textarea, input[type="text"], input:not([type])');
        if (input && isVisible(input)) return input;
        const active = document.activeElement;
        if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) return active;
        const parent = valueCell.parentElement;
        if (parent) { input = parent.querySelector('textarea, input[type="text"], input:not([type])'); if (input && isVisible(input)) return input; }
        const cellRect = valueCell.getBoundingClientRect();
        const allInputs = document.querySelectorAll('textarea, input[type="text"]');
        for (const inp of allInputs) {
            if (!isVisible(inp) || inp.closest('#paste-from-rosebread-btn')) continue;
            const rect = inp.getBoundingClientRect();
            if (Math.abs(rect.top - cellRect.top) < 60 && Math.abs(rect.left - cellRect.left) < 200) return inp;
        }
        return null;
    }

    async function typeAndSelectAirtableOption(searchInput, value, fieldName) {
        searchInput.focus(); await delay(50);
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) nativeSetter.call(searchInput, '');
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        await delay(50);
        for (const char of value) {
            searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: char, bubbles: true }));
            searchInput.dispatchEvent(new KeyboardEvent('keypress', { key: char, bubbles: true }));
            if (nativeSetter) nativeSetter.call(searchInput, searchInput.value + char);
            searchInput.dispatchEvent(new InputEvent('input', { data: char, inputType: 'insertText', bubbles: true }));
            searchInput.dispatchEvent(new KeyboardEvent('keyup', { key: char, bubbles: true }));
            await delay(25);
        }
        let found = await waitFor(() => findAirtableDropdownOptionSync(value), 800, 50);
        if (found) { await clickAirtableElement(found); return true; }
        searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, code: 'Enter', bubbles: true }));
        await delay(100);
        return true;
    }

    function findAirtableDropdownSearchInput() {
        const selectors = [
            'input[placeholder*="Find"]', 'input[placeholder*="Search"]',
            'input[placeholder*="find"]', 'input[placeholder*="search"]',
            'input[placeholder*="Filter"]', 'input[placeholder*="filter"]',
            'input[placeholder*="Type"]', '[role="combobox"]',
            '.autocomplete input', '.selectMenu input',
            '[class*="searchInput"] input', '[class*="selectInput"] input',
            '[class*="dropdown"] input[type="text"]', '[class*="menu"] input[type="text"]'
        ];
        for (const selector of selectors) {
            const inputs = document.querySelectorAll(selector);
            for (const input of inputs) { if (isVisible(input)) return input; }
        }
        const active = document.activeElement;
        if (active && active.tagName === 'INPUT' && active.type === 'text') return active;
        return null;
    }

    function findAirtableRecordPickerInput() {
        const searchContainers = [
            document.getElementById('detailView'),
            ...document.querySelectorAll('[role="dialog"], [class*="portal"], [class*="Portal"], [class*="overlay"], [class*="Overlay"], [class*="popover"], [class*="Popover"], [class*="modal"], [class*="Modal"], [class*="foreignRecordPicker"], [class*="recordPicker"], [class*="RecordPicker"], [class*="linkedRecord"], [class*="LinkedRecord"], [class*="expandedRecord"]')
        ].filter(Boolean);

        const inputSelectors = [
            'input[placeholder*="record"]', 'input[placeholder*="Record"]',
            'input[placeholder*="Search"]', 'input[placeholder*="search"]',
            'input[placeholder*="Find"]', 'input[placeholder*="find"]',
            'input[placeholder*="type"]', 'input[placeholder*="Type"]',
            'input[placeholder*="filter"]', 'input[placeholder*="Filter"]',
            '[role="combobox"]', 'input[type="text"]'
        ];

        for (const container of searchContainers) {
            if (!container || !isVisible(container)) continue;
            for (const selector of inputSelectors) {
                const inputs = container.querySelectorAll(selector);
                for (const input of inputs) {
                    if (!isVisible(input)) continue;
                    if (input.closest('[class*="sidebar"]') || input.closest('[class*="Sidebar"]') || input.closest('[class*="viewList"]') || input.closest('[class*="navigation"]') || input.closest('nav')) continue;
                    const rect = input.getBoundingClientRect();
                    if (rect.left < 250 && rect.width < 200) continue;
                    return input;
                }
            }
        }
        const active = document.activeElement;
        if (active && active.tagName === 'INPUT' && active.type === 'text') {
            const rect = active.getBoundingClientRect();
            if (rect.left > 250) return active;
        }
        return null;
    }

    function findAirtableCreateRecordOption(value) {
        const selectors = ['[class*="createOption"]', '[class*="CreateOption"]', '[class*="createRecord"]', '[class*="CreateRecord"]', '[class*="addOption"]', '[class*="AddOption"]', '[role="option"]', '[role="menuitem"]'];
        for (const selector of selectors) {
            const elements = document.querySelectorAll(selector);
            for (const el of elements) {
                if (!isVisible(el)) continue;
                const text = el.textContent.trim().toLowerCase();
                if (text.includes('create') || text.includes('add new') || text.includes('add record')) return el;
            }
        }
        return null;
    }

    function findAirtableDateInput(parentElement) {
        const searchAreas = [parentElement, parentElement?.closest('[class*="cell"]'), parentElement?.closest('[class*="field"]'), parentElement?.parentElement?.parentElement, document.getElementById('detailView')].filter(Boolean);
        const dateSelectors = ['input[type="date"]', 'input[placeholder*="date"]', 'input[placeholder*="Date"]', 'input[placeholder*="/"]', 'input[placeholder*="-"]', 'input[placeholder*="MM"]', 'input[placeholder*="mm"]', 'input[placeholder*="YYYY"]', 'input[placeholder*="yyyy"]', 'input[class*="date"]', 'input[class*="Date"]', '[class*="dateInput"] input', '[class*="DateInput"] input', '[class*="dateEditor"] input', '[class*="DateEditor"] input'];
        for (const area of searchAreas) {
            if (!area || !isVisible(area)) continue;
            for (const selector of dateSelectors) {
                const inputs = area.querySelectorAll(selector);
                for (const input of inputs) { if (isVisible(input)) return input; }
            }
        }
        const allInputs = document.querySelectorAll('input[type="text"], input[type="date"]');
        for (const input of allInputs) {
            if (!isVisible(input)) continue;
            const ph = (input.placeholder || '').toLowerCase();
            const cls = (input.className || '').toLowerCase();
            if (ph.includes('date') || ph.includes('mm/dd') || ph.includes('yyyy') || ph.includes('m/d/') || cls.includes('date')) return input;
        }
        const active = document.activeElement;
        if (active && active.tagName === 'INPUT') {
            const ph = (active.placeholder || '').toLowerCase();
            if (active.type === 'date' || ph.includes('date') || ph.includes('/')) return active;
        }
        return null;
    }

    function findAirtableTodayButton() {
        const selectors = ['button[aria-label*="Today"]', 'button[aria-label*="today"]', '[class*="todayButton"]', '[class*="TodayButton"]'];
        for (const selector of selectors) {
            const elements = document.querySelectorAll(selector);
            for (const el of elements) { if (isVisible(el) && el.textContent.trim().toLowerCase().includes('today')) return el; }
        }
        const overlays = document.querySelectorAll('[role="dialog"], [class*="portal"], [class*="popover"], [class*="datePicker"]');
        for (const overlay of overlays) {
            if (!isVisible(overlay)) continue;
            const buttons = overlay.querySelectorAll('button, [role="button"], a');
            for (const btn of buttons) { if (isVisible(btn) && btn.textContent.trim().toLowerCase() === 'today') return btn; }
        }
        return null;
    }

    function findAirtableTodayInCalendar() {
        const selectors = ['[aria-current="date"]', '[class*="isToday"]', '[class*="today"]', '[class*="Today"]', '[class*="currentDay"]', '[data-today="true"]', 'td.today'];
        for (const selector of selectors) {
            const elements = document.querySelectorAll(selector);
            for (const el of elements) { if (isVisible(el)) return el; }
        }
        const today = new Date().getDate().toString();
        const calendarCells = document.querySelectorAll('[role="gridcell"], [class*="calendarDay"], [class*="dayCell"]');
        for (const cell of calendarCells) {
            if (!isVisible(cell)) continue;
            if (cell.textContent.trim() === today) {
                const opacity = parseFloat(window.getComputedStyle(cell).opacity);
                if (opacity > 0.5) return cell;
            }
        }
        return null;
    }

    // ================================================================
    // AIRTABLE: MAIN PASTE LOGIC
    // ================================================================

    async function pasteDataToAirtable() {
        const storedData = GM_getValue('airtableData');
        if (!storedData) { alert('No data found. Please collect data from Rosebread first.'); return; }
        try {
            const data = JSON.parse(storedData);

            if (data.scheduleType && CONFIG.scheduleTypeMap.hasOwnProperty(data.scheduleType)) {
                data.scheduleType = CONFIG.scheduleTypeMap[data.scheduleType];
            }

            alert(
                `Captured Data:\n\n` +
                `Audit ID: ${data.auditId || 'N/A'}\n` +
                `Site ID: ${data.siteId || 'N/A'}\n` +
                `Country: ${data.country || 'N/A'}\n` +
                `Audit Type: ${data.auditType || 'N/A'}\n` +
                `Schedule Type: ${data.scheduleType || '(blank - will skip)'}\n` +
                `Today's Date: ${data.todaysDate || 'N/A'}\n` +
                `Audit Company: ${data.auditCompany || 'N/A'}\n\n` +
                `⚠️ IMPORTANT: Do NOT close the detail popup while pasting!`
            );

            const mappings = CONFIG.airtableFieldMappings[data.auditCompany];
            if (!mappings) { alert('Unsupported audit company: ' + data.auditCompany); return; }

            const detailReady = await waitFor(() => document.getElementById('detailView'), 5000, 100);
            if (!detailReady) { alert('Could not find the Airtable detail view. Please open a record first.'); return; }
            await delay(300);

            let filledCount = 0, failedFields = [], skippedFields = [];

            for (let i = 0; i < mappings.length; i++) {
                const mapping = mappings[i];
                const value = data[mapping.key];

                console.log(`\n────── Field ${i + 1}/${mappings.length}: "${mapping.name}" ──────`);

                if (!value || value.trim() === '') {
                    if (mapping.key === 'scheduleType') {
                        skippedFields.push(mapping.name + ' (blank)');
                        console.log(`⏭️ "${mapping.name}" skipped — blank value`);
                    } else {
                        console.log(`⏭️ "${mapping.name}" skipped — no value`);
                    }
                    continue;
                }

                await deselectCurrentField();
                await delay(150);

                let success = false;
                try {
                    success = await fillAirtableFieldByLabel(mapping.label, value, mapping.type, mapping.name);
                } catch (err) {
                    console.error(`Error filling "${mapping.name}":`, err);
                    success = false;
                }

                if (success) {
                    filledCount++;
                    console.log(`✅ "${mapping.name}" — SUCCESS`);
                } else {
                    failedFields.push(mapping.name);
                    console.log(`❌ "${mapping.name}" — FAILED`);
                }

                await deselectCurrentField();
                await delay(400);
            }

            console.log(`\n★★★ PASTE COMPLETE: ${filledCount} filled, ${failedFields.length} failed ★★★`);

            let resultMessage = `✅ Paste completed for ${data.auditCompany}!\n\n`;
            resultMessage += `Filled: ${filledCount} / ${mappings.length} fields\n`;
            if (skippedFields.length > 0) resultMessage += `Skipped: ${skippedFields.join(', ')}\n`;
            if (failedFields.length > 0) {
                resultMessage += `\n❌ Failed fields: ${failedFields.join(', ')}\n`;
                resultMessage += `\nTip: You may need to fill these manually.`;
            }
            alert(resultMessage);

            GM_deleteValue('airtableData');
            const pasteBtn = document.getElementById('paste-from-rosebread-btn');
            if (pasteBtn) pasteBtn.remove();

        } catch (error) {
            console.error('Error pasting data to Airtable:', error);
            alert('Error pasting data: ' + error.message);
        }
    }

})();