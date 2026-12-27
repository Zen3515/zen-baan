"""Set up Zen Baan once, then configure individual dashboard cards."""

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .assets import DOMAIN


class ZenBaanFlow(ConfigFlow, domain=DOMAIN):
    """One frontend registration for all properties."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Request confirmation before registering the module."""
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            return self.async_create_entry(title="Zen Baan", data={})
        return self.async_show_form(step_id="user")
