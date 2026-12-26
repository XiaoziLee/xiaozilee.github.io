---
title: 笔记
layout: default
section: notes
permalink: /notes/
---
{% include catalog.html %}
<div class="narrow page">
  {% if thoughts.size > 0 %}
  <h1>碎碎念</h1>
  {% assign topics = thoughts | map: 'tags' | join: '|' | split: '|' | uniq %}
  {% if topics.size > 0 %}{% include filters.html %}{% endif %}
  <div class="timeline">{% for entry in thoughts %}{% include note.html entry=entry %}{% endfor %}</div>
  {% else %}
  <h1>学习笔记</h1>
  {% for entry in studies reversed %}{% include reading.html entry=entry brief=true %}{% endfor %}
  {% endif %}
</div>
