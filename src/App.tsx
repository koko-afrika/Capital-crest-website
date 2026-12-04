import React, { useEffect, useMemo, useState } from 'react';
const auth = {
  async getUser() {
    return localStorage.getItem('cc_admin_token') ? { id: 'admin' } : null;
  },
};
const api = {
  async request(method: string, path: string, body?: unknown, options?: { params?: Record<string, string> }) {
    const url = new URL(path, window.location.origin);
    Object.entries(options?.params || {}).forEach(([key, value]) => url.searchParams.set(key, value));
    const token = localStorage.getItem('cc_admin_token');
    const response = await fetch(url.toString(), {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return { data };
  },
  get(path: string, options?: { params?: Record<string, string> }) { return this.request('GET', path, undefined, options); },
  post(path: string, body?: unknown) { return this.request('POST', path, body); },
  put(path: string, body?: unknown) { return this.request('PUT', path, body); },
  delete(path: string, options?: { params?: Record<string, string> }) { return this.request('DELETE', path, undefined, options); },
};
import './index.css';

const starter = {
  brand: 'CAPITALCREST',
  tagline: 'RISE. INVEST. THRIVE.',
  phone: '+234 000 000 0000',
  email: 'hello@capitalcrestrealty.com',
  nav: ['Home', 'Properties', 'Developments', 'About', 'Contact'],
  heroEyebrow: 'REAL ESTATE, REDEFINED',
  heroTitle: 'A higher standard of living.',
  heroText:
    'Discover exceptional homes and prime land in Abuja’s most sought-after locations.',
  heroImage:
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85',
  accent: '#c99a32',
  navy: '#102d50',
  font: 'Cormorant Garamond',
  bodyFont: 'DM Sans',
  aboutTitle: 'Built on trust. Defined by excellence.',
  aboutText:
    'CapitalCrest Realty helps discerning buyers and investors secure exceptional property opportunities with confidence, clarity and care.',
  properties: [
    {
      id: 'katampe',
      name: 'The Elegant City',
      location: 'Katampe Main, Abuja',
      type: 'Luxury residences',
      image:
        'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85',
      price: '₦360,000,000',
      description: '600sqm · 4 Bedroom Luxury Town House',
    },
    {
      id: 'kurudu',
      name: 'New Dawn Estate',
      location: 'Kurudu, Abuja',
      type: 'Residential estate',
      image:
        'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
      price: '₦1,800,000',
      description: '180sqm · 3 Bedroom Terrace Duplex with BQ',
    },
    {
      id: 'apo',
      name: 'Crest View',
      location: 'Apo Tafyi, Abuja',
      type: 'Premium plots',
      image:
        'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85',
      price: '₦9,000,000',
      description: '180sqm · FCDA R of O',
    },
    {
      id: 'guzape',
      name: 'Crest View',
      location: 'Apo-Guzape II, Abuja',
      type: 'Luxury homes & land',
      image:
        'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
      price: '₦9,000,000',
      description: '180sqm · 3 Bedroom Terrace Duplex with BQ',
    },
  ],
  footerText: 'Exceptional property. Enduring value.',
  office: 'Puskin Mall, beside GTB, Jabi, Abuja',
};
function App() {
  const [site, setSite] = useState(starter),
    [page, setPage] = useState('Home'),
    [menu, setMenu] = useState(false),
    [user, setUser] = useState(null),
    [owner, setOwner] = useState(false),
    [admin, setAdmin] = useState(false),
    [tab, setTab] = useState('Overview'),
    [files, setFiles] = useState([]),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [lead, setLead] = useState({ name: '', email: '', phone: '', message: '' });
  const [edit, setEdit] = useState(null);
  useEffect(() => {
    (async () => {
      try {
        const u = await auth.getUser();
        setUser(u);
        const s = await api.get('/api/site');
        if (s.data?.site) setSite(s.data.site);
        if (u) {
          try {
            await api.get('/api/admin/check');
            setOwner(true);
          } catch {
            setOwner(false);
          }
        }
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty('--gold', site.accent);
    document.documentElement.style.setProperty('--navy', site.navy);
    document.documentElement.style.setProperty(
      '--display',
      "'" + site.font + "',serif"
    );
    document.documentElement.style.setProperty(
      '--body',
      "'" + site.bodyFont + "',sans-serif"
    );
  }, [site]);
  const save = async next => {
    setSite(next);
    try {
      await api.put('/api/site', { site: next });
      setNotice('Website changes saved and published.');
    } catch (e) {
      setNotice('Could not save changes. Please sign in as the app owner.');
    }
  };
  const loadFiles = async () => {
    try {
      const r = await api.get('/api/files');
      setFiles(r.data.paths || []);
    } catch {
      setNotice('File access is available to the app owner only.');
    }
  };
  const upload = async list => {
    for (const file of Array.from(list)) {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await api.post('/api/files', {
        name: file.name,
        content: data,
        contentType: file.type || 'application/octet-stream',
      });
    }
    await loadFiles();
    setNotice('Upload complete.');
  };
  const removeFile = async path => {
    if (!confirm('Permanently delete ' + path + '?')) return;
    await api.delete('/api/files', { params: { path } });
    await loadFiles();
  };
  const renameFile = async path => {
    const name = prompt('New file name', path.split('/').pop());
    if (!name) return;
    await api.post('/api/files/rename', { path, name });
    await loadFiles();
  };
  const submitLead = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/api/leads', lead);
      setNotice('Thank you. Our team will be in touch shortly.');
      setLead({ name: '', email: '', phone: '', message: '' });
    } catch {
      setNotice('Your message could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const nav = site.nav || starter.nav;
  const isAdmin = page === 'Admin';
  const propertyEditor = p => (
    <div className="edit-row" key={p.id}>
      <input
        value={p.name}
        onChange={e =>
          setSite(s => ({
            ...s,
            properties: s.properties.map(x =>
              x.id === p.id ? { ...x, name: e.target.value } : x
            ),
          }))
        }
      />
      <input
        value={p.location}
        onChange={e =>
          setSite(s => ({
            ...s,
            properties: s.properties.map(x =>
              x.id === p.id ? { ...x, location: e.target.value } : x
            ),
          }))
        }
      />
      <input
        value={p.price}
        onChange={e =>
          setSite(s => ({
            ...s,
            properties: s.properties.map(x =>
              x.id === p.id ? { ...x, price: e.target.value } : x
            ),
          }))
        }
      />
      <button
        className="small danger"
        onClick={() =>
          setSite(s => ({
            ...s,
            properties: s.properties.filter(x => x.id !== p.id),
          }))
        }
      >
        Remove
      </button>
    </div>
  );
  return (
    <>
      <header className="topbar">
        <a className="brand" onClick={() => setPage('Home')}>
          <img className="brand-logo" src="/resources/capitalcrest-logo.jpg" alt="CapitalCrest Realty Ltd. logo" />
          <span>
            {site.brand}
            <small>{site.tagline}</small>
          </span>
        </a>
        <button className="mobile-menu" onClick={() => setMenu(!menu)}>
          ☰
        </button>
        <nav className={menu ? 'open' : ''}>
          {nav.map(n => (
            <a
              key={n}
              className={page === n ? 'active' : ''}
              onClick={() => {
                setPage(n);
                setMenu(false);
              }}
            >
              {n}
            </a>
          ))}
          <button
            className="nav-cta"
            onClick={() => {
              setPage('Contact');
              document
                .getElementById('contact')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Enquire now ↗
          </button>
        </nav>
      </header>
      {isAdmin ? (
        <main className="admin-shell">
          <aside className="sidebar">
            <div className="side-label">WORKSPACE</div>
            {[
              'Overview',
              'Website content',
              'Properties',
              'Brand & fonts',
              'File manager',
              'Enquiries',
            ].map(t => (
              <button
                className={tab === t ? 'selected' : ''}
                onClick={() => {
                  setTab(t);
                  if (t === 'File manager') loadFiles();
                }}
              >
                {t}
              </button>
            ))}
            <button className="back-site" onClick={() => setPage('Home')}>
              ← View website
            </button>
          </aside>
          <section className="admin-main">
            <div className="admin-head">
              <div>
                <span className="eyebrow">CAPITALCREST CONTROL ROOM</span>
                <h1>{tab}</h1>
                <p>Manage your public website and digital assets.</p>
              </div>
              <button className="gold-btn" onClick={() => save(site)}>
                Save changes
              </button>
            </div>
            {notice && <div className="notice">{notice}</div>}
            {tab === 'Overview' && (
              <div className="stat-grid">
                <div className="stat">
                  <small>LIVE WEBSITE</small>
                  <b>Online</b>
                  <span>Public experience</span>
                </div>
                <div className="stat">
                  <small>LISTED PROPERTIES</small>
                  <b>{site.properties.length}</b>
                  <span>Active listings</span>
                </div>
                <div className="stat">
                  <small>BRAND SYSTEM</small>
                  <b>Editable</b>
                  <span>Fonts, colours & layout</span>
                </div>
                <div className="stat">
                  <small>MEDIA LIBRARY</small>
                  <b>Full access</b>
                  <span>Upload · rename · delete</span>
                </div>
                <div className="panel wide">
                  <h3>Quick actions</h3>
                  <div className="quick">
                    <button onClick={() => setTab('Properties')}>
                      ＋ Add / edit properties
                    </button>
                    <button onClick={() => setTab('Brand & fonts')}>
                      Aa Change typography
                    </button>
                    <button
                      onClick={() => {
                        setTab('File manager');
                        loadFiles();
                      }}
                    >
                      ▧ Manage website files
                    </button>
                  </div>
                </div>
              </div>
            )}
            {tab === 'Website content' && (
              <div className="panel form-grid">
                <label>
                  Hero eyebrow
                  <input
                    value={site.heroEyebrow}
                    onChange={e =>
                      setSite({ ...site, heroEyebrow: e.target.value })
                    }
                  />
                </label>
                <label>
                  Hero headline
                  <input
                    value={site.heroTitle}
                    onChange={e =>
                      setSite({ ...site, heroTitle: e.target.value })
                    }
                  />
                </label>
                <label className="full">
                  Hero description
                  <textarea
                    value={site.heroText}
                    onChange={e =>
                      setSite({ ...site, heroText: e.target.value })
                    }
                  />
                </label>
                <label>
                  Hero image URL
                  <input
                    value={site.heroImage}
                    onChange={e =>
                      setSite({ ...site, heroImage: e.target.value })
                    }
                  />
                </label>
                <label>
                  About heading
                  <input
                    value={site.aboutTitle}
                    onChange={e =>
                      setSite({ ...site, aboutTitle: e.target.value })
                    }
                  />
                </label>
                <label className="full">
                  About text
                  <textarea
                    value={site.aboutText}
                    onChange={e =>
                      setSite({ ...site, aboutText: e.target.value })
                    }
                  />
                </label>
                <label>
                  Footer line
                  <input
                    value={site.footerText}
                    onChange={e =>
                      setSite({ ...site, footerText: e.target.value })
                    }
                  />
                </label>
                <label>
                  Office address
                  <input
                    value={site.office}
                    onChange={e => setSite({ ...site, office: e.target.value })}
                  />
                </label>
                <button className="gold-btn" onClick={() => save(site)}>
                  Save website content
                </button>
              </div>
            )}
            {tab === 'Properties' && (
              <div className="panel">
                <div className="panel-title">
                  <h3>Property portfolio</h3>
                  <button
                    className="gold-btn"
                    onClick={() =>
                      setSite(s => ({
                        ...s,
                        properties: [
                          ...s.properties,
                          {
                            id: 'property-' + Date.now(),
                            name: 'New development',
                            location: 'Abuja, Nigeria',
                            type: 'Residential',
                            image:
                              'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
                            price: 'Price on request',
                            description: 'Add property details',
                          },
                        ],
                      }))
                    }
                  >
                    ＋ Add property
                  </button>
                </div>
                {site.properties.map(propertyEditor)}
                <p className="hint">
                  Edit the name, location and price inline. Save changes to
                  publish.
                </p>
                <button className="gold-btn" onClick={() => save(site)}>
                  Save property portfolio
                </button>
              </div>
            )}
            {tab === 'Brand & fonts' && (
              <div className="panel form-grid">
                <label>
                  Display font
                  <select
                    value={site.font}
                    onChange={e => setSite({ ...site, font: e.target.value })}
                  >
                    {[
                      'Cormorant Garamond',
                      'Playfair Display',
                      'DM Serif Display',
                      'Lora',
                      'Libre Baskerville',
                      'Montserrat',
                      'DM Sans',
                    ].map(f => (
                      <option>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Body font
                  <select
                    value={site.bodyFont}
                    onChange={e =>
                      setSite({ ...site, bodyFont: e.target.value })
                    }
                  >
                    {[
                      'DM Sans',
                      'Manrope',
                      'Montserrat',
                      'Lato',
                      'Lora',
                      'Cormorant Garamond',
                    ].map(f => (
                      <option>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Gold accent
                  <input
                    type="color"
                    value={site.accent}
                    onChange={e => setSite({ ...site, accent: e.target.value })}
                  />
                </label>
                <label>
                  Navy brand colour
                  <input
                    type="color"
                    value={site.navy}
                    onChange={e => setSite({ ...site, navy: e.target.value })}
                  />
                </label>
                <div className="preview full">
                  <span>LIVE TYPE PREVIEW</span>
                  <h2 style={{ fontFamily: site.font }}>
                    A higher standard of living.
                  </h2>
                  <p style={{ fontFamily: site.bodyFont }}>
                    Beautiful spaces. Enduring value. Exceptional service.
                  </p>
                </div>
                <button className="gold-btn" onClick={() => save(site)}>
                  Apply brand system
                </button>
              </div>
            )}
            {tab === 'File manager' && (
              <div className="panel">
                <div className="panel-title">
                  <div>
                    <h3>Website file library</h3>
                    <p>
                      Upload, download, rename and permanently delete stored
                      assets.
                    </p>
                  </div>
                  <label className="gold-btn upload-btn">
                    ＋ Upload files
                    <input
                      type="file"
                      multiple
                      onChange={e => upload(e.target.files)}
                    />
                  </label>
                </div>
                <div className="file-list">
                  {files.map(f => (
                    <div className="file-item">
                      <span>▧ {f}</span>
                      <div>
                        <button
                          className="small"
                          onClick={async () => {
                            const r = await api.get('/api/files/download', {
                              params: { path: f },
                            });
                            window.open(r.data.url, '_blank');
                          }}
                        >
                          Download
                        </button>
                        <button className="small" onClick={() => renameFile(f)}>
                          Rename
                        </button>
                        <button
                          className="small danger"
                          onClick={() => removeFile(f)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {!files.length && (
                    <div className="empty">
                      No uploaded files yet. Upload your first brand asset,
                      property image or document.
                    </div>
                  )}
                </div>
              </div>
            )}
            {tab === 'Enquiries' && (
              <div className="panel">
                <p>
                  Enquiries are collected securely in the website backend.
                  Contact your administrator for access to the lead inbox.
                </p>
                <button
                  className="gold-btn"
                  onClick={async () => {
                    const r = await api.get('/api/leads');
                    setNotice('Enquiries loaded: ' + r.data.items.length);
                  }}
                >
                  Refresh enquiry count
                </button>
              </div>
            )}
          </section>
        </main>
      ) : (
        <>
          <main>
            <section className="hero">
              <div className="hero-copy">
                <span className="eyebrow">{site.heroEyebrow}</span>
                <h1>{site.heroTitle}</h1>
                <p>{site.heroText}</p>
                <div className="hero-actions">
                  <button
                    className="gold-btn"
                    onClick={() => setPage('Properties')}
                  >
                    Explore properties <span>↗</span>
                  </button>
                  <button
                    className="text-btn"
                    onClick={() => setPage('Contact')}
                  >
                    Speak to an advisor <span>→</span>
                  </button>
                </div>
                <div className="hero-note">
                  <span className="dot"></span> Abuja · Property investment ·
                  Luxury living
                </div>
              </div>
              <div className="hero-visual">
                <img src={site.heroImage} alt="Contemporary luxury residence" />
                <div className="image-caption">
                  <span>01 / SIGNATURE LIVING</span>
                  <b>Spaces that move you.</b>
                </div>
                <div className="vertical-label">CAPITALCREST REALTY LTD.</div>
              </div>
              <div className="hero-index">
                01 <i></i> 04
              </div>
            </section>
            <section className="trust-strip">
              <span>01 — SELECTED LOCATIONS</span>
              <b>Abuja, Nigeria</b>
              <span>02 — RESIDENTIAL & LAND</span>
              <b>Rise. Invest. Thrive.</b>
            </section>
            <section className="signature-intro">
              <div className="signature-visual">
                <div className="signature-visual-main">
                  <img src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1300&q=88" alt="Contemporary luxury home exterior" />
                </div>
                <div className="signature-visual-detail">
                  <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=88" alt="Refined luxury interior" />
                </div>
                <div className="signature-seal">
                  <strong>CC</strong>
                  PROPERTY. PURPOSE. PROGRESS.
                </div>
              </div>
              <div className="signature-copy">
                <span className="eyebrow">THE CAPITALCREST SIGNATURE</span>
                <h2>More than a property. <em>A lasting legacy.</em></h2>
                <p>We bring together considered locations, distinctive homes and land opportunities for people building a future with confidence. Explore a portfolio shaped around quality, clarity and long-term value.</p>
                <div className="signature-values">
                  <div className="signature-value"><b>01</b><span>Prime Abuja locations</span></div>
                  <div className="signature-value"><b>02</b><span>Homes with distinction</span></div>
                  <div className="signature-value"><b>03</b><span>Investment-led guidance</span></div>
                </div>
                <button className="gold-btn" onClick={() => setPage('About')}>Discover CapitalCrest ↗</button>
              </div>
            </section>
            <section className="section properties" id="properties">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">THE PORTFOLIO</span>
                  <h2>
                    Find your place
                    <br />
                    <em>in the future.</em>
                  </h2>
                </div>
                <p>
                  From exceptional residences to strategic land investments,
                  discover opportunities selected for how you want to live and
                  grow.
                </p>
              </div>
              <div className="property-grid">
                {site.properties.map((p, i) => (
                  <article className="property-card">
                    <div className="property-photo">
                      <img src={p.image} alt={p.name} />
                      <span className="property-number">0{i + 1}</span>
                      <span className="property-tag">{p.type}</span>
                    </div>
                    <div className="property-info">
                      <div>
                        <h3>{p.name}</h3>
                        <p>⌖ {p.location}</p>
                      </div>
                      <b>{p.price}</b>
                      <small>{p.description}</small>
                      <button
                        onClick={() => {
                          setPage('Contact');
                          setLead(l => ({
                            ...l,
                            message:
                              'I am interested in ' +
                              p.name +
                              ' at ' +
                              p.location +
                              '.',
                          }));
                        }}
                      >
                        Request details ↗
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <section className="about-section">
              <div className="about-image">
                <img
                  src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85"
                  alt="Architectural detail"
                />
                <span>THE CAPITALCREST DIFFERENCE</span>
              </div>
              <div className="about-copy">
                <span className="eyebrow">OUR PHILOSOPHY</span>
                <h2>{site.aboutTitle}</h2>
                <p>{site.aboutText}</p>
                <div className="about-sign">
                  CC <span>CapitalCrest Realty Ltd.</span>
                </div>
                <button className="text-btn" onClick={() => setPage('About')}>
                  Discover our approach →
                </button>
              </div>
            </section>
            <section className="cta-band">
              <div>
                <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
                <h2>
                  Make room for
                  <br />
                  <em>what matters.</em>
                </h2>
              </div>
              <button className="gold-btn" onClick={() => setPage('Contact')}>
                Let’s talk property ↗
              </button>
            </section>
            <section className="contact-section" id="contact">
              <div>
                <span className="eyebrow">START A CONVERSATION</span>
                <h2>
                  Let’s find
                  <br />
                  <em>your next move.</em>
                </h2>
                <p>
                  Tell us what you’re looking for. Our team will help you take
                  the next step with clarity.
                </p>
                <p>
                  ✉ {site.email}
                  <br />☎ {site.phone}
                  <br />⌖ {site.office}
                </p>
              </div>
              <form onSubmit={submitLead}>
                <input
                  required
                  placeholder="Your name"
                  value={lead.name}
                  onChange={e => setLead({ ...lead, name: e.target.value })}
                />
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={lead.email}
                  onChange={e => setLead({ ...lead, email: e.target.value })}
                />
                <input
                  placeholder="Phone number"
                  value={lead.phone}
                  onChange={e => setLead({ ...lead, phone: e.target.value })}
                />
                <textarea
                  placeholder="Tell us about your property goals"
                  value={lead.message}
                  onChange={e => setLead({ ...lead, message: e.target.value })}
                />
                <button className="gold-btn" disabled={busy}>
                  {busy ? 'Sending…' : 'Send enquiry ↗'}
                </button>
              </form>
            </section>
          </main>
          <footer>
            <div className="footer-brand">
              <a className="brand">
                <img className="brand-logo" src="/resources/capitalcrest-logo.jpg" alt="CapitalCrest Realty Ltd. logo" />
                <span>
                  {site.brand}
                  <small>{site.tagline}</small>
                </span>
              </a>
              <p>{site.footerText}</p>
            </div>
            <div>
              <span>EXPLORE</span>
              {nav.map(n => (
                <a onClick={() => setPage(n)}>{n}</a>
              ))}
            </div>
            <div>
              <span>VISIT US</span>
              <p>{site.office}</p>
              <p>{site.email}</p>
              <p>{site.phone}</p>
            </div>
            <div className="footer-bottom">
              © {new Date().getFullYear()} CapitalCrest Realty Ltd.{' '}
              <button
                onClick={() => {
                  const token = window.prompt('Enter your CapitalCrest administrator access token');
                  if (!token) return;
                  localStorage.setItem('cc_admin_token', token);
                  setPage('Admin');
                  setTab('Overview');
                }}
              >
                Admin access ↗
              </button>
            </div>
          </footer>
        </>
      )}
      {page === 'Admin' && null}
      {notice && (
        <div className="toast" onClick={() => setNotice('')}>
          {notice}　×
        </div>
      )}
    </>
  );
}
export default App;
