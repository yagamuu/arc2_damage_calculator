import "vuetify/styles";
import { createVuetify } from "vuetify";

// Vuetify 3 以降の入力欄は既定で内側に余白のある filled になり、狭い列ではラベルや値が
// 読めなくなる。Vuetify 2 と同じ余白のない下線の形にそろえる
const underlined = { variant: "underlined" } as const;

export default createVuetify({
  defaults: {
    VTextField: underlined,
    VSelect: underlined,
    VAutocomplete: underlined
  },
  theme: {
    defaultTheme: "dark"
  }
});
