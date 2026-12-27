import { viewsFor } from './model.js';

// Names are only needed in the editor. A running card reads its own ID from hass.
export class OpeningEditor {
  constructor(send) {
    this.send = send;
    this.root = document.createElement('details');
    this.root.id = 'opening';
    this.root.hidden = true;
    this.root.innerHTML = `
      <summary>Opening view <span></span></summary>
      <label>Default for everyone<select id="default-floor"></select></label>
      <strong>By user</strong>
      <small>Pick a starting view for each account. Everyone can still switch views.</small>
      <div id="user-floors"></div>
      <small class="account-status" role="status"></small>`;
    this.shared = this.root.querySelector('#default-floor');
    this.list = this.root.querySelector('#user-floors');
    this.status = this.root.querySelector('.account-status');
    this.root.ontoggle = () => {
      if (this.root.open) this.loadUsers();
    };
    this.root.onchange = ({ target }) => {
      const next = { ...this.raw };
      const user = target.dataset.user;
      if (user) {
        const overrides = { ...next.user_floors };
        if (target.value) overrides[user] = target.value;
        else delete overrides[user];
        if (Object.keys(overrides).length) next.user_floors = overrides;
        else delete next.user_floors;
      } else if (target.value) next.default_floor = target.value;
      else delete next.default_floor;
      this.send(next);
    };
  }
  reset() {
    this.root.hidden = true;
    this.root.open = false;
    this.views = this.users = null;
    this.list.replaceChildren();
    this.status.textContent = '';
  }
  set hass(ha) {
    const changed =
      this.ha?.user?.id !== ha.user?.id || this.ha?.user?.is_admin !== ha.user?.is_admin;
    this.ha = ha;
    if (changed) {
      this.users = null;
      this.list.replaceChildren();
      if (this.root.open) this.loadUsers();
    }
  }
  open(home) {
    this.views = viewsFor(home);
    this.first = home.floors[0];
    this.root.hidden = false;
    this.render();
  }
  setConfig(raw) {
    this.raw = raw;
    if (this.views) this.render();
  }
  async loadUsers() {
    if (this.users || !this.views) return;
    const users = (this.users = new Map());
    const me = this.ha.user;
    if (me?.id) users.set(me.id, (me.name || 'Current user') + ' (you)');
    this.status.textContent = '';
    if (me?.is_admin && this.ha.callWS) {
      this.status.textContent = 'Loading accounts…';
      try {
        const accounts = await this.ha.callWS({ type: 'config/auth/list' });
        if (this.users !== users) return;
        this.status.textContent = '';
        const active = accounts.filter((a) => a.is_active && !a.system_generated);
        for (const account of active) {
          if (account.id === me.id) continue;
          const name = account.name || account.username || account.id;
          const duplicate = active.some((a) => a.id !== account.id && a.name === name);
          users.set(
            account.id,
            duplicate ? name + ' · ' + (account.username || account.id.slice(0, 8)) : name,
          );
        }
      } catch {
        if (this.users !== users) return;
        this.status.textContent =
          'Could not load other accounts. You can still edit the saved choices.';
      }
    } else {
      this.status.textContent = 'Open the editor as an administrator to list all accounts.';
    }
    this.render();
  }
  render() {
    const shared = this.raw.default_floor;
    const overrides = this.raw.user_floors || {};
    const fallback = this.views.find((v) => v.id === shared) || this.first;
    const name = fallback.name || fallback.id;
    const count = Object.keys(overrides).length;
    this.root.querySelector('summary span').textContent =
      name + (count ? ' · ' + count + (count === 1 ? ' override' : ' overrides') : '');
    const options = (select, value, label) => {
      select.replaceChildren(new Option(label, ''));
      for (const view of this.views) select.add(new Option(view.name || view.id, view.id));
      if (value && !this.views.some((v) => v.id === value))
        select.add(new Option('Unavailable · ' + value, value));
      select.value = value || '';
    };
    options(this.shared, shared, 'Automatic · ' + (this.first.name || this.first.id));
    if (!this.users) return;
    const accounts = new Map(this.users);
    for (const id of Object.keys(overrides))
      if (!accounts.has(id)) accounts.set(id, 'Saved ID · ' + id);
    // Keep the focused dropdown in place when an assignment changes.
    const rows = new Map(
      [...this.list.querySelectorAll('select')].map((el) => [el.dataset.user, el]),
    );
    for (const [id, select] of rows) if (!accounts.has(id)) select.parentElement.remove();
    for (const [id, label] of accounts) {
      let select = rows.get(id);
      if (!select) {
        const row = document.createElement('label');
        select = document.createElement('select');
        select.dataset.user = id;
        row.append(label, select);
        this.list.append(row);
      } else select.parentElement.firstChild.textContent = label;
      options(select, overrides[id], 'Use default · ' + name);
    }
  }
}
