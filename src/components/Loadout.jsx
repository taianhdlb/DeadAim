import React from 'react';
import { Check, Crosshair } from 'lucide-react';
import { WEAPONS, weaponFor } from '../game/config';
import WeaponPreview from './WeaponPreview';

export default function Loadout({ settings, update }) {
  const current = weaponFor(settings.weapon);
  return (
    <section className="loadout">
      <div className="section-heading">
        <div>
          <h3>
            Chọn vũ khí <span>04</span>
          </h3>
          <p>{settings.game === 'cs2' ? 'Counter-Strike 2' : 'Valorant'}</p>
        </div>
        <span className="section-note">
          VŨ KHÍ <Crosshair size={16} />
        </span>
      </div>
      <div className="loadout-body">
        <div className="weapon-options">
          {WEAPONS.map((w, i) => (
            <button
              key={w.id}
              className={'weapon-option ' + (current.id === w.id ? 'active' : '')}
              onClick={() => update('weapon', w.id)}
              aria-pressed={current.id === w.id}
            >
              <span className="weapon-number">0{i + 1}</span>
              <span>
                <small>{w.type}</small>
                <b>{w[settings.game]}</b>
              </span>
              <span className="weapon-capacity">
                {w.rounds[settings.game]}
                <small>RDS</small>
              </span>
              {current.id === w.id && <Check size={16} />}
            </button>
          ))}
        </div>
        <div className="weapon-showcase">
          <span className="model-label">{settings.game.toUpperCase()}</span>
          <WeaponPreview weapon={current} game={settings.game} />
          <div className="weapon-details">
            <div>
              <h4>{current[settings.game]}</h4>
              <p>{current.description}</p>
            </div>
            <div>
              <b>{current.rpm}</b>
              <small>RPM MÔ PHỎNG</small>
            </div>
            <div>
              <b>{current.reload.toFixed(1)}s</b>
              <small>NẠP ĐẠN</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
