---
layout: default
section: home
---
{% include catalog.html %}
<section class="hero">
  <div>
    <h1>你好，我是 <span>{{ site.title }}<svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 210 12"><path d="M3.5 9C41 3 147 0 205.5 7M118 5c17-1 64 0 78 4" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg></span></h1>
    <p>偶尔写点长文，随手记下 AI 时代的碎碎念。</p>
    {% include connect.html %}
  </div>
  <img class="hero-art" width="1752" height="897" fetchpriority="high" src="{{ '/assets/blog/desk.webp' | relative_url }}" alt="黑猫坐在电脑旁看纸飞机">
</section>
<div class="home-grid">
  <div class="stream">
    {% if thoughts.size > 0 %}
    <section>
      {% include section.html title='碎碎念' icon='chat' url='/notes/' %}
      <div class="timeline">{% for entry in thoughts limit:3 %}{% include note.html entry=entry %}{% endfor %}</div>
    </section>
    {% endif %}
    <section class="latest" id="recent" data-catalog="home" tabindex="-1">
      {% include section.html title='最近文章' icon='pen' url='/articles/' %}
      <div data-results>
        {% for entry in readings limit:site.readings_per_page %}{% include reading.html entry=entry brief=true %}{% endfor %}
      </div>
      {% include pagination.html %}
    </section>
  </div>
  <aside class="browse">
    <section><h2>按主题</h2>
    {% assign topics_for_count = raw_topics | split: '|' %}
    {% for name in topics %}
      {% assign matches = topics_for_count | where_exp: "value", "value == name" %}
      <a href="{{ '/articles/' | relative_url }}?topic={{ name | url_encode }}">{{ name | escape }}<span>{{ matches.size }}</span></a>
    {% endfor %}</section>
    <section><h2>按年份</h2>
    {% for year in years %}
      <a href="{{ '/articles/' | relative_url }}?year={{ year.name }}">{{ year.name }}<span>{{ year.items.size }}</span></a>
    {% endfor %}</section>
  </aside>
</div>
