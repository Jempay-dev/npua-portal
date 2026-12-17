// The permissions of an account as small grey chips (on Օգտատերեր and on an ինստիտուտ's page).

import { PERMISSIONS } from "../../data/constants.js";

export default function PermissionChips({ permissions }) {
  return (
    <div className="chips">
      {permissions.map((permission) => (
        <span key={permission} className="chip chip--small">
          {PERMISSIONS[permission]}
        </span>
      ))}
    </div>
  );
}
