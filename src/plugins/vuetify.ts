import "vuetify/styles";
import "@/styles/vuetify2-layout.css";
import { createVuetify } from "vuetify";

// Vuetify 3 以降の入力欄は既定で内側に余白のある filled になり、狭い列ではラベルや値が
// 読めなくなる。Vuetify 2 と同じ余白のない下線の形にそろえる
const underlined = { variant: "underlined" } as const;
// Vuetify 2 では選ばれたタブやオンのスイッチ・チェックボックスが primary の色で示されたが、
// Vuetify 4 では既定の色が付かず、どのタブが選ばれているか見分けにくい
const primary = { color: "primary" };

export default createVuetify({
  defaults: {
    VTextField: underlined,
    VSelect: underlined,
    VAutocomplete: underlined,
    VTabs: primary,
    VSwitch: primary,
    VCheckbox: primary
  },
  theme: {
    defaultTheme: "dark"
  }
});
